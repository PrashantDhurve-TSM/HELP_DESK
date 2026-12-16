import type { PropsWithChildren } from 'react'
import type { Permission } from '@helpdesk/shared'
import { usePermission } from '../hooks/usePermission'

interface CanProps extends PropsWithChildren {
  permission: Permission
}

export function Can({ permission, children }: CanProps) {
  return usePermission(permission) ? children : null
}
