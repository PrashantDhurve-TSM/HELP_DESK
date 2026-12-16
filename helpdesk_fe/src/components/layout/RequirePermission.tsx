import { Navigate, Outlet } from 'react-router-dom'
import type { Permission } from '@helpdesk/shared'
import { usePermission } from '../../hooks/usePermission'

export function RequirePermission({ permission }: { permission: Permission }) {
  return usePermission(permission) ? <Outlet /> : <Navigate to="/forbidden" replace />
}
