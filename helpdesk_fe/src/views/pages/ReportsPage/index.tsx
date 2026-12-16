import { useState } from 'react'
import { Link } from 'react-router-dom'
import { dashboardApi } from '../../../api/dashboardApi'
import { downloadBlob } from '../../../utils/downloadBlob'
import { PageHeader } from '../../../components/ui/PageHeader'
import { cardClass, pageClass, primaryButtonClass, secondaryButtonClass } from '../../../components/ui/styles'

export function ReportsPage() {
  const [downloading, setDownloading] = useState(false)

  async function download() {
    setDownloading(true)
    try {
      downloadBlob(await dashboardApi.csv(), 'helpdesk-report.csv')
    } finally {
      setDownloading(false)
    }
  }

  return (
    <section className={pageClass}>
      <PageHeader
        title="Reports"
        description="Export helpdesk data."
        actions={
          <Link to="/dashboard" className={secondaryButtonClass}>
            Dashboard
          </Link>
        }
      />

      <section className={`${cardClass} max-w-2xl`}>
        <h2 className="text-base font-extrabold text-[#1A1730]">Ticket CSV report</h2>
        <p className="mt-2 text-sm leading-relaxed text-[#5B6481]">
          Download a CSV snapshot of all tickets, statuses, priorities, assignees, and SLA timestamps.
        </p>
        <div className="mt-4">
          <button className={primaryButtonClass} type="button" disabled={downloading} onClick={() => void download()}>
            {downloading ? 'Downloading...' : 'Download ticket report'}
          </button>
        </div>
      </section>
    </section>
  )
}
