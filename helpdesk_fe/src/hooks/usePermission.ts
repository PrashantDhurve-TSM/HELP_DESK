import { hasPermission, type Permission } from '@helpdesk/shared'
import { useAppSelector } from '../app/hooks'

export function usePermission(permission: Permission): boolean {
  const role = useAppSelector((state) => state.auth.user?.role)
  return role ? hasPermission(role, permission) : false
}
