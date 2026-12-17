import {
  ArrowRight,
  Bell,
  Building2,
  CheckCheck,
  Gauge,
  LayoutDashboard,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  ShieldCheck,
  Tags,
  ChevronRight,
  TicketPlus,
  Tickets,
  UserRound,
  Users,
  UsersRound,
  X,
  type LucideIcon,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { usePermission } from '../../hooks/usePermission'
import { navigation } from '../../constants/navigation'
import { notificationsApi } from '../../api/notificationsApi'
import { useApi } from '../../hooks/useApi'

const icons: Record<string, LucideIcon> = {
  '/profile': UserRound,
  '/home': LayoutDashboard,
  '/tickets': Tickets,
  '/tickets/new': TicketPlus,
  '/approvals': ShieldCheck,
  '/team-queue': UsersRound,
  '/queue': Tickets,
  '/users': Users,
  '/teams': UsersRound,
  '/categories': Tags,
  '/settings/sla': Settings,
  '/settings/offices': Building2,
  '/dashboard': Gauge,
  '/all-tickets': Tickets,
  '/reports': Gauge,
  '/notifications': Bell,
}

export function AppShell() {
  const { user, signOut } = useAuth()
  const can = usePermission
  const navigate = useNavigate()
  const location = useLocation()
  const [collapsed, setCollapsed] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [markingAll, setMarkingAll] = useState(false)
  const notificationsContainerRef = useRef<HTMLDivElement>(null)
  const notificationsTriggerRef = useRef<HTMLButtonElement>(null)
  const notificationsPanelRef = useRef<HTMLDivElement>(null)
  const notifications = useApi('notifications', notificationsApi.list)
  const unreadCount = notifications.data?.filter((notification) => !notification.isRead).length ?? 0

  useEffect(() => {
    if (!notificationsOpen) return

    notificationsPanelRef.current?.focus()

    function handlePointerDown(event: PointerEvent) {
      if (
        notificationsContainerRef.current &&
        !notificationsContainerRef.current.contains(event.target as Node)
      ) {
        setNotificationsOpen(false)
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.stopPropagation()
        setNotificationsOpen(false)
        notificationsTriggerRef.current?.focus()
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [notificationsOpen])

  const visibleNav = navigation
    .filter((item) => item.to !== '/notifications')
    .filter((item) => !item.permission || can(item.permission))
    .filter((item) => !item.roles || (user && item.roles.includes(user.role)))

  const initials = (user?.name ?? 'U')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()

  // Breadcrumb for the top bar: the deepest visible nav item that owns this path.
  const activeNav = [...visibleNav].reverse().find(
    (item) => location.pathname === item.to || location.pathname.startsWith(`${item.to}/`),
  ) ?? visibleNav[0]

  return (
    <div
      className="min-h-dvh bg-[#F6F6FB] text-[#1A1730] md:flex"
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          setNotificationsOpen(false)
          setMobileMenuOpen(false)
        }
      }}
    >
      <aside
        className={`sticky top-0 z-30 hidden h-dvh flex-col overflow-hidden bg-linear-to-b from-[#221E4B] via-[#15132B] to-[#131126] p-3 text-white transition-[width] duration-200 md:flex ${
          collapsed ? 'w-20' : 'w-60'
        }`}
      >
        {/* Lit, not flat: a soft violet glow behind the panel */}
        <div aria-hidden className="pointer-events-none absolute -top-24 left-1/2 size-64 -translate-x-1/2 rounded-full bg-[#6D28D9]/30 blur-3xl" />

        <Link
          to="/home"
          className={`relative mb-4 flex h-11 items-center gap-3 rounded-xl px-2.5 font-bold transition hover:bg-white/5 ${
            collapsed ? 'justify-center px-0' : ''
          }`}
        >
          <span className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-linear-to-br from-[#8B5CF6] to-[#5B21B6] font-extrabold text-white shadow-[0_8px_18px_-6px_rgba(109,40,217,.9)]">
            H
          </span>
          {!collapsed && <span className="text-sm font-extrabold tracking-tight text-white">Helpdesk</span>}
        </Link>

        <nav className="relative grid gap-1.5 overflow-y-auto" aria-label="Primary">
          {visibleNav.map((item) => {
            const Icon = icons[item.to] ?? Tickets
            return (
              <NavLink
                key={item.to}
                to={item.to}
                title={collapsed ? item.label : undefined}
                className={({ isActive }) =>
                  `group relative flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition ${
                    collapsed ? 'justify-center px-0' : ''
                  } ${
                    isActive
                      ? 'bg-linear-to-r from-[#6D28D9] to-[#8B5CF6] text-white shadow-[0_10px_22px_-10px_rgba(109,40,217,.9)]'
                      : 'text-[#C9C5D8] hover:bg-white/[.07] hover:text-white'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span
                      className={`grid size-8 shrink-0 place-items-center rounded-lg transition ${
                        isActive ? 'bg-white/15 text-white' : 'bg-white/[.06] text-[#B9B3D0] group-hover:text-white'
                      }`}
                    >
                      <Icon size={18} />
                    </span>
                    <span className={collapsed ? 'sr-only' : 'truncate'}>{item.label}</span>
                  </>
                )}
              </NavLink>
            )
          })}
        </nav>

        <div className="relative mt-auto grid gap-1.5 pt-3">
          <div aria-hidden className="absolute inset-x-2 top-0 h-px bg-linear-to-r from-transparent via-white/15 to-transparent" />
          <Link
            to="/profile"
            className={`flex items-center gap-3 rounded-2xl bg-white/[.06] p-2 ring-1 ring-white/10 transition hover:bg-white/10 ${
              collapsed ? 'justify-center' : ''
            }`}
            title={collapsed ? user?.name : undefined}
          >
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-linear-to-br from-[#F3EEFF] to-[#DDD6FE] text-xs font-extrabold text-[#5B21B6] ring-2 ring-[#6D28D9]/50">
              {initials}
            </span>
            {!collapsed && (
              <span className="min-w-0 flex-1">
                <strong className="block truncate text-sm font-bold text-white">{user?.name}</strong>
                <small className="block truncate text-xs text-[#DDD6FE]">{user?.role.replaceAll('_', ' ')}</small>
              </span>
            )}
          </Link>
          <button
            className={`flex h-10 items-center gap-3 rounded-xl px-3 text-sm font-semibold text-[#C9C5D8] transition hover:bg-white/10 hover:text-white ${
              collapsed ? 'justify-center px-0' : ''
            }`}
            type="button"
            onClick={() => void signOut()}
            aria-label="Sign out"
            title={collapsed ? 'Sign out' : undefined}
          >
            <LogOut size={18} className="shrink-0" />
            <span className={collapsed ? 'sr-only' : 'block'}>Sign out</span>
          </button>
          <button
            className={`flex h-10 items-center gap-3 rounded-xl px-3 text-sm font-semibold text-[#C9C5D8] transition hover:bg-white/10 hover:text-white ${
              collapsed ? 'justify-center px-0' : ''
            }`}
            type="button"
            onClick={() => setCollapsed((value) => !value)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <PanelLeftOpen size={18} className="shrink-0" /> : <PanelLeftClose size={18} className="shrink-0" />}
            <span className={collapsed ? 'sr-only' : 'block'}>{collapsed ? 'Expand' : 'Collapse'}</span>
          </button>
        </div>
      </aside>

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 flex md:hidden">
          <div className="fixed inset-0 bg-[#15132B]/55" onClick={() => setMobileMenuOpen(false)} />
          <aside className="relative z-10 flex w-72 max-w-[82vw] flex-col overflow-hidden bg-linear-to-b from-[#221E4B] via-[#15132B] to-[#131126] p-4 text-white shadow-2xl">
            <div aria-hidden className="pointer-events-none absolute -top-24 left-1/2 size-56 -translate-x-1/2 rounded-full bg-[#6D28D9]/30 blur-3xl" />
            <div className="relative mb-4 flex items-center justify-between">
              <Link to="/home" className="flex items-center gap-3" onClick={() => setMobileMenuOpen(false)}>
                <span className="grid size-9 place-items-center rounded-[10px] bg-linear-to-br from-[#8B5CF6] to-[#5B21B6] font-extrabold text-white shadow-[0_8px_18px_-6px_rgba(109,40,217,.9)]">
                  H
                </span>
                <strong className="text-sm font-extrabold">Helpdesk</strong>
              </Link>
              <button
                type="button"
                aria-label="Close menu"
                onClick={() => setMobileMenuOpen(false)}
                className="grid size-9 place-items-center rounded-xl text-[#C9C5D8] hover:bg-white/10 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>
            <nav className="grid gap-1 overflow-y-auto">
              {visibleNav.map((item) => {
                const Icon = icons[item.to] ?? Tickets
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      `flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition ${
                        isActive
                          ? 'bg-linear-to-r from-[#6D28D9] to-[#8B5CF6] text-white shadow-[0_10px_22px_-10px_rgba(109,40,217,.9)]'
                          : 'text-[#C9C5D8] hover:bg-white/[.07] hover:text-white'
                      }`
                    }
                  >
                    <Icon size={19} />
                    <span>{item.label}</span>
                  </NavLink>
                )
              })}
            </nav>
            <div className="mt-auto border-t border-white/10 pt-3">
              <button
                className="flex h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-semibold text-[#C9C5D8] hover:bg-white/10 hover:text-white"
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false)
                  void signOut()
                }}
              >
                <LogOut size={18} />
                <span>Sign out </span>
              </button>
            </div>
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 border-b border-[#ECEAF4] bg-white/80 backdrop-blur-xl">
          <div className="flex min-h-16 items-center justify-between gap-4 px-4 md:px-8">
            <div className="flex items-center gap-3">
              <button
                type="button"
                aria-label="Open menu"
                onClick={() => setMobileMenuOpen(true)}
                className="grid size-9 place-items-center rounded-xl border border-[#ECEAF4] bg-white text-[#1A1730] hover:bg-[#F3EEFF] md:hidden"
              >
                <Menu size={18} />
              </button>
              <Link to="/home" className="flex items-center gap-2.5 md:hidden">
                <span className="grid size-8 place-items-center rounded-[10px] bg-[#6D28D9] text-xs font-extrabold text-white">
                  H
                </span>
                <strong className="text-sm font-extrabold text-[#1A1730]">Helpdesk</strong>
              </Link>
              {/* Desktop: brand mark + where you are */}
              <div className="hidden items-center gap-2.5 md:flex">
                <Link
                  to="/home"
                  aria-label="Helpdesk home"
                  className="grid size-9 place-items-center rounded-[11px] bg-linear-to-br from-[#3B1585] to-[#6D28D9] text-sm font-extrabold text-white shadow-[0_8px_18px_-8px_rgba(109,40,217,.7)]"
                >
                  H
                </Link>
                <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm">
                  <span className="font-bold text-[#8B91A7]">Helpdesk</span>
                  <ChevronRight size={14} className="text-[#B9B3D0]" aria-hidden />
                  <strong className="font-extrabold tracking-tight text-[#1A1730]">{activeNav?.label ?? 'Home'}</strong>
                </nav>
              </div>
            </div>

          <div className="flex items-center gap-3">
            <div className="relative z-40" ref={notificationsContainerRef}>
              <button
                ref={notificationsTriggerRef}
                className={`relative grid size-9 place-items-center rounded-full border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6D28D9] focus-visible:ring-offset-2 ${
                  notificationsOpen
                    ? 'border-[#6D28D9] bg-[#F3EEFF] text-[#6D28D9]'
                    : 'border-[#ECEAF4] bg-white text-[#1A1730] hover:border-[#DDD3FA] hover:bg-[#F7F4FF]'
                }`}
                type="button"
                aria-label={unreadCount > 0 ? `Notifications (${unreadCount} unread)` : 'Notifications'}
                aria-haspopup="dialog"
                aria-expanded={notificationsOpen}
                aria-controls="notifications-popover"
                onClick={() => setNotificationsOpen((value) => !value)}
              >
                <Bell size={18} />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 grid min-h-4.5 min-w-4.5 place-items-center rounded-full bg-[#B4232A] px-1 text-[10px] font-bold text-white ring-2 ring-white">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </button>

              {notificationsOpen && (
                <div
                  id="notifications-popover"
                  ref={notificationsPanelRef}
                  tabIndex={-1}
                  role="dialog"
                  aria-label="Notifications"
                  className="absolute right-0 top-11 w-[min(368px,calc(100vw-32px))] overflow-hidden rounded-2xl border border-[#ECEAF4] bg-white shadow-[0_20px_55px_-14px_rgba(26,23,48,.22)] outline-none"
                >
                  <div className="flex items-center justify-between gap-3 border-b border-[#F2F0F8] bg-[#FAF9FE] px-4 py-3">
                    <div className="flex items-center gap-2">
                      <strong className="text-sm font-extrabold text-[#1A1730]">Notifications</strong>
                      {unreadCount > 0 && (
                        <span className="rounded-full bg-[#F3EEFF] px-2 py-0.5 text-[11px] font-bold tabular-nums text-[#6D28D9]">
                          {unreadCount} new
                        </span>
                      )}
                    </div>
                    {unreadCount > 0 && (
                      <button
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-bold text-[#6D28D9] transition hover:bg-[#F3EEFF] hover:text-[#5B21B6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6D28D9] disabled:opacity-55"
                        type="button"
                        disabled={markingAll}
                        onClick={async () => {
                          const unreadIds =
                            notifications.data?.filter((item) => !item.isRead).map((item) => item._id) ?? []
                          if (!unreadIds.length) return
                          setMarkingAll(true)
                          try {
                            await notificationsApi.read(unreadIds)
                            await notifications.mutate()
                          } finally {
                            setMarkingAll(false)
                          }
                        }}
                      >
                        <CheckCheck size={14} />
                        {markingAll ? 'Marking...' : 'Mark all read'}
                      </button>
                    )}
                  </div>

                  <div className="max-h-88 divide-y divide-[#F2F0F8] overflow-y-auto">
                    {notifications.isLoading && (
                      <div className="grid gap-3 p-4" role="status" aria-label="Loading notifications">
                        {[0, 1, 2].map((i) => (
                          <div key={i} className="grid gap-1.5">
                            <div className="h-3 w-24 animate-pulse rounded bg-[#ECE8F7]" />
                            <div className="h-3.5 w-full animate-pulse rounded bg-[#F1EEFA]" />
                          </div>
                        ))}
                      </div>
                    )}
                    {notifications.error && (
                      <p className="p-4 text-sm font-semibold text-[#B4232A]">Could not load notifications.</p>
                    )}
                    {!notifications.isLoading && !notifications.error && !notifications.data?.length && (
                      <div className="px-4 py-7 text-center">
                        <span className="mx-auto grid size-10 place-items-center rounded-xl bg-[#F3EEFF] text-[#6D28D9]">
                          <Bell size={18} />
                        </span>
                        <p className="mt-2.5 text-sm font-bold text-[#1A1730]">All caught up</p>
                        <p className="mt-0.5 text-xs text-[#5B6481]">No notifications yet.</p>
                      </div>
                    )}
                    {notifications.data?.slice(0, 5).map((notification) => {
                      const unread = !notification.isRead
                      return (
                        <button
                          className={`group flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-[#F7F4FF] focus-visible:bg-[#F7F4FF] focus-visible:outline-none ${
                            unread ? 'bg-[#FAF7FF]' : 'bg-white'
                          }`}
                          type="button"
                          key={notification._id}
                          onClick={async () => {
                            if (unread) {
                              await notificationsApi.read([notification._id])
                              await notifications.mutate()
                            }
                            setNotificationsOpen(false)
                            if (notification.ticket) {
                              navigate(`/tickets/${notification.ticket}`)
                            }
                          }}
                        >
                          <span
                            aria-hidden="true"
                            className={`mt-1.5 size-2 shrink-0 rounded-full ${
                              unread ? 'bg-[#6D28D9]' : 'bg-[#E2DFEC]'
                            }`}
                          />
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center justify-between gap-2">
                              <strong
                                className={`truncate text-xs ${
                                  unread ? 'font-bold text-[#1A1730]' : 'font-semibold text-[#5B6481]'
                                }`}
                              >
                                {formatNotificationType(notification.type)}
                              </strong>
                              {notification.createdAt && (
                                <span className="shrink-0 text-[11px] tabular-nums text-[#8B91A7]">
                                  {formatRelativeTime(notification.createdAt)}
                                </span>
                              )}
                            </span>
                            <span
                              className={`mt-0.5 line-clamp-2 block text-xs leading-relaxed ${
                                unread ? 'text-[#1A1730]' : 'text-[#5B6481]'
                              }`}
                            >
                              {notification.message}
                            </span>
                          </span>
                        </button>
                      )
                    })}
                  </div>

                  <NavLink
                    className="flex items-center justify-center gap-1.5 border-t border-[#F2F0F8] bg-[#FAF9FE] px-4 py-2.5 text-xs font-bold text-[#6D28D9] transition hover:bg-[#F3EEFF] hover:text-[#5B21B6] focus-visible:bg-[#F3EEFF] focus-visible:outline-none"
                    to="/notifications"
                    onClick={() => setNotificationsOpen(false)}
                  >
                    View all notifications
                    <ArrowRight size={13} />
                  </NavLink>
                </div>
              )}
            </div>
            <Link
              to="/profile"
              className="hidden items-center gap-2 rounded-full border border-[#ECEAF4] bg-white py-1.5 pl-1.5 pr-3.5 shadow-[0_6px_16px_-10px_rgba(26,23,48,.3)] transition hover:border-[#DDD3FA] hover:bg-[#F7F4FF] sm:flex"
            >
              <span className="grid size-7 place-items-center rounded-full bg-linear-to-br from-[#3B1585] to-[#6D28D9] text-[11px] font-extrabold text-white">
                {initials}
              </span>
              <span className="text-sm font-bold text-[#1A1730]">{user?.name}</span>
            </Link>
            </div>
          </div>
          {/* Signature accent hairline under the bar */}
          {/* <div aria-hidden className="h-px bg-linear-to-r from-transparent via-[#6D28D9]/40 to-transparent" /> */}
        </header>

        <main className="pb-24 md:pb-6">
          <Outlet />
        </main>
      </div>

     
    </div>
  )
}

function formatNotificationType(type: string): string {
  const text = type.replaceAll('_', ' ').toLowerCase()
  return text.charAt(0).toUpperCase() + text.slice(1)
}

function formatRelativeTime(value: string): string {
  const time = new Date(value).getTime()
  if (Number.isNaN(time)) return ''
  const minutes = Math.floor((Date.now() - time) / 60_000)
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days === 1) return '1d ago'
  return `${days}d ago`
}
