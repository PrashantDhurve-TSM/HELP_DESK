import { useState, type FormEvent } from 'react'
import { teamsApi } from '../../../api/teamsApi'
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

export function TeamsPage() {
  const { data, error, isLoading, mutate } = useApi('teams', teamsApi.list)
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function createTeam(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formElement = event.currentTarget
    const form = new FormData(formElement)
    setMessage('')
    setSubmitting(true)
    try {
      await teamsApi.create({ name: form.get('name'), memberIds: [] })
      formElement.reset()
      setMessage('Team created')
      await mutate()
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className={pageClass}>
      <PageHeader title="Teams" description="Manage support teams and membership." />

      <form className={`${cardClass} mb-5 grid gap-3`} onSubmit={createTeam}>
        <h2 className="text-base font-extrabold text-[#1A1730]">Create team</h2>
        <div className="flex flex-col gap-3 sm:flex-row">
          <input className={inputClass} name="name" placeholder="Team name" required />
          <button className={`${primaryButtonClass} shrink-0`} type="submit" disabled={submitting}>
            {submitting ? 'Creating...' : 'Create team'}
          </button>
        </div>
        {message && <p className="text-xs font-bold text-[#13713F]">{message}</p>}
      </form>

      {isLoading && <LoadingState />}
      {error && <ErrorState message="Could not load teams." />}
      {!isLoading && !error && !data?.length && <EmptyState message="No teams found." />}
      {data?.length ? (
        <div className={tableWrapClass}>
          <table className={tableClass}>
            <thead>
              <tr>
                {['Name', 'Members', 'Status'].map((heading) => (
                  <th className={thClass} key={heading}>
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2F0F8]">
              {data.map((team) => (
                <tr key={team._id} className="transition hover:bg-[#FAF9FE]">
                  <td className={`${tdClass} font-semibold`}>{team.name}</td>
                  <td className={`${tdClass} tabular-nums text-[#5B6481]`}>{team.members.length}</td>
                  <td className={tdClass}>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                        team.isActive ? 'bg-[#E1F5E9] text-[#13713F]' : 'bg-[#ECEFF6] text-[#4C5573]'
                      }`}
                    >
                      <span className={`size-1.5 rounded-full ${team.isActive ? 'bg-[#16A34A]' : 'bg-[#8A93AD]'}`} />
                      {team.isActive ? 'Active' : 'Inactive'}
                    </span>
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
