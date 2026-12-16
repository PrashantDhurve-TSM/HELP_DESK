import { useState } from 'react'
import { Link } from 'react-router-dom'
import { notificationsApi } from '../../../api/notificationsApi'
import { useApi } from '../../../hooks/useApi'
import { PageHeader } from '../../../components/ui/PageHeader'
import { LoadingState } from '../../../components/ui/LoadingState'
import { EmptyState } from '../../../components/ui/EmptyState'
import { ErrorState } from '../../../components/ui/ErrorState'
import { cardClass, pageClass, primaryButtonClass, secondaryButtonClass } from '../../../components/ui/styles'

export function NotificationsPage() {
  const { data, error, isLoading, mutate } = useApi('notifications', notificationsApi.list)
  const [filter, setFilter] = useState<'all' | 'unread'>('all')
  const [busyId, setBusyId] = useState<string | null>(null)

  const unreadIds = data?.filter((item) => !item.isRead).map((item) => item._id) ?? []
  const items = filter === 'unread' ? (data?.filter((item) => !item.isRead) ?? []) : (data ?? [])

  async function read(ids: string[]) {
    if (!ids.length) return
    setBusyId(ids.length === 1 ? ids[0] : 'all')
    try {
      await notificationsApi.read(ids)
      await mutate()
    } finally {
      setBusyId(null)
    }
  }

  return (
    <section className={pageClass}>
      <PageHeader
        title="Notifications"
        description="Updates on your support requests."
        actions={
          unreadIds.length > 0 ? (
            <button
              className={primaryButtonClass}
              type="button"
              disabled={busyId === 'all'}
              onClick={() => void read(unreadIds)}
            >
              {busyId === 'all' ? 'Marking...' : 'Mark all read'}
            </button>
          ) : undefined
        }
      />

      <div className="mb-5 inline-flex rounded-xl border border-[#ECEAF4] bg-white p-1 shadow-[0_8px_24px_-18px_rgba(26,23,48,.16)]">
        <button
          type="button"
          onClick={() => setFilter('all')}
          className={`rounded-lg px-4 py-2 text-sm font-bold transition ${
            filter === 'all' ? 'bg-[#6D28D9] text-white' : 'text-[#5B6481] hover:text-[#1A1730]'
          }`}
        >
          All ({data?.length ?? 0})
        </button>
        <button
          type="button"
          onClick={() => setFilter('unread')}
          className={`rounded-lg px-4 py-2 text-sm font-bold transition ${
            filter === 'unread' ? 'bg-[#6D28D9] text-white' : 'text-[#5B6481] hover:text-[#1A1730]'
          }`}
        >
          Unread ({unreadIds.length})
        </button>
      </div>

      {isLoading && <LoadingState />}
      {error && <ErrorState message="Could not load notifications." />}
      {!isLoading && !error && !items.length && (
        <EmptyState
          title={filter === 'unread' ? 'All caught up' : 'No notifications'}
          message={filter === 'unread' ? 'You have no unread notifications.' : 'Updates will appear here.'}
        />
      )}

      {items.length > 0 && (
        <div className="grid gap-3">
          {items.map((notification) => {
            const unread = !notification.isRead
            return (
              <article
                className={`${cardClass} flex flex-wrap items-center justify-between gap-4 p-4 sm:flex-nowrap sm:p-5 ${
                  unread ? 'border-[#DDD3FA] bg-[#FCFAFF]' : ''
                }`}
                key={notification._id}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        unread ? 'bg-[#F3EEFF] text-[#6D28D9]' : 'bg-[#ECEFF6] text-[#4C5573]'
                      }`}
                    >
                      <span className={`size-1.5 rounded-full ${unread ? 'bg-[#6D28D9]' : 'bg-[#8A93AD]'}`} />
                      {notification.type.replaceAll('_', ' ').toLowerCase()}
                    </span>
                    {notification.createdAt && (
                      <span className="text-xs text-[#8B91A7]">
                        {new Date(notification.createdAt).toLocaleString()}
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-sm text-[#1A1730]">{notification.message}</p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {notification.ticket && (
                    <Link to={`/tickets/${notification.ticket}`} className={secondaryButtonClass}>
                      Open ticket
                    </Link>
                  )}
                  {unread && (
                    <button
                      className={primaryButtonClass}
                      type="button"
                      disabled={busyId === notification._id}
                      onClick={() => void read([notification._id])}
                    >
                      {busyId === notification._id ? 'Saving...' : 'Mark read'}
                    </button>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}
