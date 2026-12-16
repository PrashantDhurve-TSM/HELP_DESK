import type { ReactNode } from 'react'
import { cardClass } from './styles'

interface EmptyStateProps {
  message: string
  title?: string
  icon?: ReactNode
  action?: ReactNode
}

export function EmptyState({ message, title, action }: EmptyStateProps) {
  return (
    <div className={`${cardClass} grid place-items-center gap-2 py-10 text-center`}>
      {title && <p className="text-base font-bold text-[#1A1730]">{title}</p>}
      <p className="text-sm text-[#5B6481]">{message}</p>
      {action && <div className="mt-2">{action}</div>}
    </div>
  )
}
