import type { TicketStatus } from '@helpdesk/shared'
import { statusSwatches } from '../../constants/designSystem'

function formatStatusLabel(status: TicketStatus): string {
  const text = status.replaceAll('_', ' ').toLowerCase()
  return text.charAt(0).toUpperCase() + text.slice(1)
}

export function StatusBadge({ status }: { status: TicketStatus }) {
  const swatch = statusSwatches[status] ?? statusSwatches.NEW
  return (
    <span
      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-xs font-bold"
      style={{ background: swatch.bg, color: swatch.fg }}
    >
      <span className="size-1.5 rounded-full" style={{ background: swatch.dot }} />
      {formatStatusLabel(status)}
    </span>
  )
}
