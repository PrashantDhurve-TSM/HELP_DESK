import { useState, type FormEvent } from 'react'
import { Role } from '@helpdesk/shared'
import { usersApi } from '../../../api/usersApi'
import { useApi } from '../../../hooks/useApi'
import { PageHeader } from '../../../components/ui/PageHeader'
import { LoadingState } from '../../../components/ui/LoadingState'
import { EmptyState } from '../../../components/ui/EmptyState'
import { ErrorState } from '../../../components/ui/ErrorState'
import {
  cardClass,
  dangerButtonClass,
  inputClass,
  pageClass,
  primaryButtonClass,
  secondaryButtonClass,
  tableClass,
  tableWrapClass,
  tdClass,
  thClass,
} from '../../../components/ui/styles'

export function UsersPage() {
  const { data, error, isLoading, mutate } = useApi('users', usersApi.list)
  const [message, setMessage] = useState('')
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function createUser(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formElement = event.currentTarget
    const form = new FormData(formElement)
    setMessage('')
    setFormError('')
    setSubmitting(true)
    try {
      await usersApi.create({
        name: form.get('name'),
        email: form.get('email'),
        role: form.get('role'),
        department: form.get('department'),
        office: form.get('office'),
      })
      formElement.reset()
      setMessage('User created')
      await mutate()
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not create user.')
    } finally {
      setSubmitting(false)
    }
  }

  async function setActive(id: string, isActive: boolean) {
    await usersApi.setActive(id, isActive)
    await mutate()
  }

  return (
    <section className={pageClass}>
      <PageHeader title="Users" description="Create and activate helpdesk users." />

      <form className={`${cardClass} mb-5 grid gap-3`} onSubmit={createUser}>
        <h2 className="text-base font-extrabold text-[#1A1730]">Add user</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_180px_1fr_1fr_auto]">
          <input className={inputClass} name="name" placeholder="Name" required />
          <input className={inputClass} name="email" type="email" placeholder="Email" required />
          <select className={inputClass} name="role" defaultValue={Role.EMPLOYEE}>
            {Object.values(Role)
              .filter((role) => role !== Role.SYSTEM)
              .map((role) => (
                <option key={role} value={role}>
                  {role.replaceAll('_', ' ')}
                </option>
              ))}
          </select>
          <input className={inputClass} name="department" placeholder="Department" />
          <input className={inputClass} name="office" placeholder="Office" />
          <button className={primaryButtonClass} type="submit" disabled={submitting}>
            {submitting ? 'Creating...' : 'Create user'}
          </button>
        </div>
        {message && <p className="text-xs font-bold text-[#13713F]">{message}</p>}
        {formError && <p className="text-xs font-bold text-[#B4232A]">{formError}</p>}
      </form>

      {isLoading && <LoadingState />}
      {error && <ErrorState message="Could not load users." />}
      {!isLoading && !error && !data?.items.length && <EmptyState message="No users found." />}
      {data?.items.length ? (
        <div className={tableWrapClass}>
          <table className={tableClass}>
            <thead>
              <tr>
                {['Name', 'Email', 'Role', 'Status', ''].map((heading) => (
                  <th className={thClass} key={heading || 'action'}>
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2F0F8]">
              {data.items.map((user) => (
                <tr key={user._id} className="transition hover:bg-[#FAF9FE]">
                  <td className={`${tdClass} font-semibold`}>{user.name}</td>
                  <td className={`${tdClass} text-[#5B6481]`}>{user.email}</td>
                  <td className={tdClass}>{user.role.replaceAll('_', ' ')}</td>
                  <td className={tdClass}>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                        user.isActive ? 'bg-[#E1F5E9] text-[#13713F]' : 'bg-[#ECEFF6] text-[#4C5573]'
                      }`}
                    >
                      <span className={`size-1.5 rounded-full ${user.isActive ? 'bg-[#16A34A]' : 'bg-[#8A93AD]'}`} />
                      {user.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className={`${tdClass} text-right`}>
                    <button
                      className={user.isActive ? dangerButtonClass : secondaryButtonClass}
                      type="button"
                      onClick={() => void setActive(user._id, !user.isActive)}
                    >
                      {user.isActive ? 'Deactivate' : 'Activate'}
                    </button>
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
