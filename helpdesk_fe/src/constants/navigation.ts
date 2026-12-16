import { Permission, Role } from '@helpdesk/shared'

export interface NavigationItem {
  label: string
  to: string
  permission?: Permission
  roles?: Role[]
}

export const navigation: NavigationItem[] = [
  { label: 'Home', to: '/home' },
  { label: 'Profile', to: '/profile' },
  { label: 'My tickets', to: '/tickets', roles: [Role.EMPLOYEE] },
  { label: 'New request', to: '/tickets/new', roles: [Role.EMPLOYEE] },
  { label: 'Approvals', to: '/approvals', roles: [Role.TEAM_LEAD, Role.ADMIN] },
  { label: 'Team queue', to: '/team-queue', roles: [Role.TEAM_LEAD] },
  { label: 'Agent queue', to: '/queue', roles: [Role.AGENT, Role.TEAM_LEAD] },
  { label: 'Users', to: '/users', permission: Permission.USER_MANAGE },
  { label: 'Teams', to: '/teams', permission: Permission.TEAM_MANAGE },
  { label: 'Categories', to: '/categories', permission: Permission.SETTINGS_MANAGE },
  { label: 'SLA settings', to: '/settings/sla', permission: Permission.SETTINGS_MANAGE },
  { label: 'Offices', to: '/settings/offices', permission: Permission.SETTINGS_MANAGE },
  { label: 'Dashboard', to: '/dashboard', permission: Permission.DASHBOARD_TEAM },
  { label: 'All tickets', to: '/all-tickets', permission: Permission.TICKET_READ_ALL },
  { label: 'Reports', to: '/reports', permission: Permission.DASHBOARD_ALL },
]
