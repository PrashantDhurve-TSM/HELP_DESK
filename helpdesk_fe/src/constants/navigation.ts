import { Permission, Role } from '@helpdesk/shared'

export interface NavigationItem {
  label: string
  to: string
  /** Sidebar section the item renders under (group headers show when expanded). */
  group?: string
  permission?: Permission
  roles?: Role[]
}

// Grouped so the sidebar reads: do work → read numbers → manage config → help.
export const navigation: NavigationItem[] = [
  // ── Workspace: day-to-day ticket work ──
  { label: 'Home', to: '/home', group: 'Workspace' },
  { label: 'My tickets', to: '/tickets', roles: [Role.EMPLOYEE], group: 'Workspace' },
  { label: 'New request', to: '/tickets/new', roles: [Role.EMPLOYEE], group: 'Workspace' },
  { label: 'Approvals', to: '/approvals', roles: [Role.TEAM_LEAD, Role.ADMIN], group: 'Workspace' },
  { label: 'Team queue', to: '/team-queue', roles: [Role.TEAM_LEAD], group: 'Workspace' },
  { label: 'Agent queue', to: '/queue', roles: [Role.AGENT, Role.TEAM_LEAD], group: 'Workspace' },
  // ── Insights: numbers + exports (the old Dashboard now lives inside Home) ──
  { label: 'Reports', to: '/reports', permission: Permission.DASHBOARD_TEAM, group: 'Insights' },
  { label: 'All tickets', to: '/all-tickets', permission: Permission.TICKET_READ_ALL, group: 'Insights' },
  // ── Manage: configuration, admin only in practice ──
  { label: 'Teams', to: '/teams', permission: Permission.TEAM_MANAGE, group: 'Manage' },
  { label: 'Categories', to: '/categories', permission: Permission.SETTINGS_MANAGE, group: 'Manage' },
  { label: 'Users', to: '/users', permission: Permission.USER_MANAGE, group: 'Manage' },
  { label: 'SLA settings', to: '/settings/sla', permission: Permission.SETTINGS_MANAGE, group: 'Manage' },
  { label: 'Offices', to: '/settings/offices', permission: Permission.SETTINGS_MANAGE, group: 'Manage' },
  // ── Support ──
  { label: 'Help', to: '/help', group: 'Support' },
]

export const NAV_GROUPS = ['Workspace', 'Insights', 'Manage', 'Support'] as const
