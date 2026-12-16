import type { Priority } from '@helpdesk/shared'
import { prioritySwatches } from '../../constants/designSystem'

function formatPriorityLabel(priority: Priority): string {
  // UI label: "Critical" for URGENT (decision Q9).
  const labels: Record<Priority, string> = {
    LOW: 'Low',
    MEDIUM: 'Medium',
    HIGH: 'High',
    URGENT: 'Critical',
  }
  return labels[priority] ?? priority
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  const swatch = prioritySwatches[priority] ?? prioritySwatches.LOW
  return (
    <span
      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-xs font-bold"
      style={{ background: swatch.bg, color: swatch.fg }}
    >
      <span className="size-1.5 rounded-full" style={{ background: swatch.dot }} />
      {formatPriorityLabel(priority)}
    </span>
  )
}
