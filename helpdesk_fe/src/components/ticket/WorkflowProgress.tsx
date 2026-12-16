import { TicketStatus } from '@helpdesk/shared'

interface ProgressStage {
  label: string
  statuses: TicketStatus[]
}

const stages: ProgressStage[] = [
  { label: 'Submitted', statuses: [TicketStatus.NEW, TicketStatus.PENDING_APPROVAL] },
  {
    label: 'Being handled',
    statuses: [TicketStatus.OPEN, TicketStatus.IN_PROGRESS, TicketStatus.WAITING_ON_REQUESTER, TicketStatus.ON_HOLD, TicketStatus.REOPENED],
  },
  { label: 'Resolved', statuses: [TicketStatus.RESOLVED] },
  { label: 'Closed', statuses: [TicketStatus.CLOSED] },
]

export function WorkflowProgress({ status }: { status: TicketStatus }) {
  const terminal = status === TicketStatus.REJECTED || status === TicketStatus.CANCELLED
  const activeIndex = terminal ? -1 : stages.findIndex((stage) => stage.statuses.includes(status))

  if (terminal) {
    return (
      <div className="rounded-xl border border-[#F9D7DA] bg-[#FFF8F8] px-4 py-3 text-sm text-[#B4232A]">
        This request ended as <strong className="font-bold">{status.replaceAll('_', ' ').toLowerCase()}</strong>.
      </div>
    )
  }

  return (
    <ol className="grid grid-cols-2 gap-2.5 sm:grid-cols-4" aria-label="Request progress">
      {stages.map((stage, index) => {
        const reached = index <= activeIndex
        return (
          <li key={stage.label} className="grid gap-1.5">
            <span
              className={`h-[5px] w-full rounded-full transition-colors ${
                reached ? 'bg-[#6D28D9]' : 'bg-[#E5DCF8]'
              }`}
            />
            <span className={`text-xs ${reached ? 'font-bold text-[#1A1730]' : 'font-medium text-[#8B91A7]'}`}>
              {stage.label}
            </span>
          </li>
        )
      })}
    </ol>
  )
}
