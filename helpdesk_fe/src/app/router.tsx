import { createBrowserRouter, Navigate } from 'react-router-dom'
import { Permission } from '@helpdesk/shared'
import { AppShell } from '../components/layout/AppShell'
import { AuthGate } from '../components/layout/AuthGate'
import { LoginPage } from '../views/pages/LoginPage'
import { ProfilePage } from '../views/pages/ProfilePage'
import { ForbiddenPage } from '../views/pages/ForbiddenPage'
import { NotFoundPage } from '../views/pages/NotFoundPage'
import { RequirePermission } from '../components/layout/RequirePermission'
import { UsersPage } from '../views/pages/UsersPage'
import { TeamsPage } from '../views/pages/TeamsPage'
import { CategoriesPage } from '../views/pages/CategoriesPage'
import { SlaSettingsPage } from '../views/pages/SlaSettingsPage'
import { OfficesPage } from '../views/pages/OfficesPage'
import { TicketsPage } from '../views/pages/TicketsPage'
import { NewRequestPage } from '../views/pages/NewRequestPage'
import { TicketDetailPage } from '../views/pages/TicketDetailPage'
import { ApprovalsPage } from '../views/pages/ApprovalsPage'
import { ApprovalLinkPage } from '../views/pages/ApprovalLinkPage'
import { HelpPage } from '../views/pages/HelpPage'
import { TeamQueuePage } from '../views/pages/TeamQueuePage'
import { QueuePage } from '../views/pages/QueuePage'
import { NotificationsPage } from '../views/pages/NotificationsPage'
import { AllTicketsPage } from '../views/pages/AllTicketsPage'
import { ReportsPage } from '../views/pages/ReportsPage'
import { HomePage } from '../views/pages/HomePage'
import { RouteErrorPage } from '../views/pages/RouteErrorPage'

export const router = createBrowserRouter([
  {
    path: '/login',
    element: <LoginPage />,
  },
  // Q5: the signed approval link works without a logged-in session — the
  // 15-minute JWT is the credential, so this route sits outside AuthGate.
  {
    path: '/approvals/link',
    element: <ApprovalLinkPage />,
  },
  {
    element: <AuthGate />,
    errorElement: <RouteErrorPage />,
    children: [
      {
        element: <AppShell />,
        children: [
          { index: true, element: <Navigate to="/home" replace /> },
          { path: 'home', element: <HomePage /> },
          { path: 'profile', element: <ProfilePage /> },
          { path: 'tickets', element: <TicketsPage /> },
          { path: 'tickets/new', element: <NewRequestPage /> },
          { path: 'tickets/:id', element: <TicketDetailPage /> },
          { path: 'notifications', element: <NotificationsPage /> },
          {
            element: <RequirePermission permission={Permission.USER_MANAGE} />,
            children: [{ path: 'users', element: <UsersPage /> }],
          },
          {
            element: <RequirePermission permission={Permission.TEAM_MANAGE} />,
            children: [{ path: 'teams', element: <TeamsPage /> }],
          },
          {
            element: <RequirePermission permission={Permission.SETTINGS_MANAGE} />,
            children: [
              { path: 'categories', element: <CategoriesPage /> },
              { path: 'settings/sla', element: <SlaSettingsPage /> },
              { path: 'settings/offices', element: <OfficesPage /> },
            ],
          },
          {
            element: <RequirePermission permission={Permission.TICKET_APPROVE} />,
            children: [{ path: 'approvals', element: <ApprovalsPage /> }],
          },
          {
            element: <RequirePermission permission={Permission.TICKET_READ_TEAM} />,
            children: [
              { path: 'team-queue', element: <TeamQueuePage /> },
              { path: 'queue', element: <QueuePage /> },
            ],
          },
          {
            element: <RequirePermission permission={Permission.DASHBOARD_TEAM} />,
            children: [
              // Dashboard merged into Home (one source of truth); keep the old
              // URL working as a redirect for existing links/bookmarks.
              { path: 'dashboard', element: <Navigate to="/home" replace /> },
            ],
          },
          {
            element: <RequirePermission permission={Permission.TICKET_READ_ALL} />,
            children: [{ path: 'all-tickets', element: <AllTicketsPage /> }],
          },
          {
            element: <RequirePermission permission={Permission.DASHBOARD_ALL} />,
            children: [{ path: 'reports', element: <ReportsPage /> }],
          },
          { path: 'forbidden', element: <ForbiddenPage /> },
          { path: 'help', element: <HelpPage /> },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
])
