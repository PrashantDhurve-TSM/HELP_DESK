import { Link } from 'react-router-dom'
import { Role } from '@helpdesk/shared'
import { useAuth } from '../../../hooks/useAuth'
import { PageHeader } from '../../../components/ui/PageHeader'
import { cardClass, dangerButtonClass, pageClass, secondaryButtonClass } from '../../../components/ui/styles'

const roleDescriptions: Record<Role, string> = {
  [Role.EMPLOYEE]: 'Submit requests, reply to support questions, and confirm or reopen resolutions.',
  [Role.TEAM_LEAD]: 'Approve requests, assign agents, and monitor team queue workloads.',
  [Role.AGENT]: 'Take ownership of tickets, post updates, ask questions, and resolve requests.',
  [Role.ADMIN]: 'Full workspace visibility with user, team, SLA, category, and override controls.',
  [Role.SYSTEM]: 'Automated platform account for SLA schedules and lifecycle routing.',
}

interface ProfileFields {
  department?: string
  manager?: string
  office?: string
  phone?: string
}

export function ProfilePage() {
  const { user, signOut } = useAuth()
  const role = user?.role ?? Role.EMPLOYEE
  const profile = (user ?? {}) as typeof user & ProfileFields

  return (
    <section className={pageClass}>
      <PageHeader
        title="My profile"
        description="Name, department, manager, office, and contact details are read-only."
        actions={
          <Link to="/home" className={secondaryButtonClass}>
            Back to home
          </Link>
        }
      />

      <section className={cardClass}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-extrabold tracking-tight text-[#1A1730]">{user?.name ?? '-'}</h2>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F3EEFF] px-3 py-1 text-xs font-bold text-[#6D28D9]">
            <span className="size-1.5 rounded-full bg-[#6D28D9]" />
            {formatRole(role)}
          </span>
        </div>

        <dl className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <ProfileField label="Department" value={profile.department} />
          <ProfileField label="Manager" value={profile.manager} />
          <ProfileField label="Office" value={profile.office} />
          <ProfileField label="Email" value={user?.email} />
        </dl>

        <dl className="mt-5 grid gap-5 border-t border-[#F2F0F8] pt-5 sm:grid-cols-2 lg:grid-cols-4">
          <ProfileField label="Phone" value={profile.phone} />
          <ProfileField label="Role" value={formatRole(role)} />
          <ProfileField label="Team" value={user?.teamId} />
        </dl>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#F2F0F8] pt-5">
          <p className="text-xs leading-relaxed text-[#5B6481]">{roleDescriptions[role]}</p>
          <button type="button" onClick={() => void signOut()} className={dangerButtonClass}>
            Sign out
          </button>
        </div>
      </section>
    </section>
  )
}

function ProfileField({ label, value }: { label: string; value?: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-medium text-[#5B6481]">{label}</dt>
      <dd className="mt-1 truncate text-sm font-bold text-[#1A1730]">{value || '—'}</dd>
    </div>
  )
}

function formatRole(role: Role): string {
  const text = role.replaceAll('_', ' ').toLowerCase()
  return text.charAt(0).toUpperCase() + text.slice(1)
}
