import { useState } from 'react'
import { BarChart3, CalendarRange, Download, FileSpreadsheet, Timer } from 'lucide-react'
import { dashboardApi } from '../../../api/dashboardApi'
import { downloadBlob } from '../../../utils/downloadBlob'
import { useToast } from '../../../components/ui/kit'
import { DashboardKpis } from '../../../components/dashboard/Kpis'
import { PageHeader } from '../../../components/ui/PageHeader'
import { cardClass, pageClass, primaryButtonClass } from '../../../components/ui/styles'

export function ReportsPage() {
  const [downloading, setDownloading] = useState(false)
  const { toast } = useToast()

  async function download() {
    setDownloading(true)
    try {
      downloadBlob(await dashboardApi.csv(), 'helpdesk-report.csv')
      toast('Report downloaded', 'success')
    } catch {
      toast('Download failed', 'error')
    } finally {
      setDownloading(false)
    }
  }

  return (
    <section className={pageClass}>
      <PageHeader
        title="Reports"
        description="Current position up top, exportable snapshots below."
      />

      {/* Dashboard KPIs pinned to the top of the reports tab */}
      <DashboardKpis />

      <div className="grid gap-5 md:grid-cols-2">
        <section className={`${cardClass} grid content-start gap-3`}>
          <div className="flex items-center gap-3">
            <span className="grid size-11 place-items-center rounded-xl bg-brand-soft text-brand">
              <FileSpreadsheet size={22} />
            </span>
            <div>
              <h2 className="text-base font-extrabold text-ink">Full ticket export</h2>
              <p className="text-xs font-semibold text-ink-soft">Every ticket in your scope, with SLA timestamps</p>
            </div>
          </div>
          <p className="text-sm leading-relaxed text-ink-soft">
            Number, title, status, priority, requester, assignee, and solve-deadline columns — one row per ticket.
            Use it for audits, hand-offs, or feeding a spreadsheet.
          </p>
          <button className={`${primaryButtonClass} w-fit`} type="button" disabled={downloading} onClick={() => void download()}>
            <Download size={16} />
            {downloading ? 'Preparing…' : 'Download ticket report'}
          </button>
        </section>

        <section className={`${cardClass} grid content-start gap-3`}>
          <div className="flex items-center gap-3">
            <span className="grid size-11 place-items-center rounded-xl bg-warn-soft text-warn">
              <BarChart3 size={22} />
            </span>
            <div>
              <h2 className="text-base font-extrabold text-ink">Trends &amp; SLA</h2>
              <p className="text-xs font-semibold text-ink-soft">Charts and KPIs live on the Dashboard</p>
            </div>
          </div>
          <p className="text-sm leading-relaxed text-ink-soft">
            The KPI strip above is the live position. For the full chart set — tickets created per day, backlog by
            age, SLA-met percentage and average rating — open your <a href="/home" className="font-bold text-brand hover:text-brand-hover">Home</a>.
          </p>
        </section>

        <section className={`${cardClass} grid content-start gap-3 md:col-span-2`}>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-ink-soft"><CalendarRange size={14} /> Last 14 days window</span>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-ink-soft"><Timer size={14} /> SLA counted from approval</span>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-ink-soft"><FileSpreadsheet size={14} /> CSV is formula-safe (injection-escaped)</span>
          </div>
        </section>
      </div>
    </section>
  )
}
