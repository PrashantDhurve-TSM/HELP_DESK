import { useState } from 'react'
import { BookOpenText, FileText, HelpCircle, LifeBuoy, Timer } from 'lucide-react'
import { pageClass } from '../../../components/ui/styles'

// Q3: the Guide's static Help page — five starter articles, no backend.
const ARTICLES = [
  {
    icon: BookOpenText,
    title: 'How the portal works',
    body: [
      'You raise a request, pick the category, and answer a few quick intake questions. The request is routed to the team that owns that category.',
      'A team lead approves it, which starts the service-level clock. From there an agent takes the ticket, works it, and resolves it with a clear note.',
      'You rate the resolution and close the ticket — or reopen it within five days if it did not hold.',
    ],
  },
  {
    icon: FileText,
    title: 'Statuses explained',
    body: [
      'Pending approval: waiting for your team lead. Open / In progress: an agent is on it. Waiting on you: the team asked a question and the clock is paused.',
      'On hold: paused by the team. Resolved: a fix or answer is provided. Closed: you rated it and the loop is complete.',
      'Rejected or cancelled requests end without a resolution.',
    ],
  },
  {
    icon: Timer,
    title: 'Service levels (SLA)',
    body: [
      'Deadlines are set per priority and counted in working minutes during office hours, starting when a request is approved.',
      'Critical is the fastest target; Low is the most relaxed. The portal shows On track, Due soon, and Late as the deadline approaches.',
      'An admin can tune these times under Settings → SLA.',
    ],
  },
  {
    icon: HelpCircle,
    title: 'Reopening a ticket',
    body: [
      'If a resolved fix stops working, use Reopen within five days of the resolution. The ticket goes back to the team, ideally to the same agent.',
      'After five days the ticket can no longer be reopened; raise a new request and reference the old number.',
    ],
  },
  {
    icon: LifeBuoy,
    title: 'Getting help with the portal',
    body: [
      'Use your in-app notifications to follow every request. If a ticket is stuck or looks wrong, your team lead or an admin can override the status — every override is recorded.',
      'For anything that looks like a security issue, contact IT directly rather than filing a normal ticket.',
    ],
  },
]

export function HelpPage() {
  const [open, setOpen] = useState(0)
  const active = ARTICLES[open]
  const Icon = active.icon

  return (
    <section className={pageClass}>
      <div className="mb-6">
        <h1 className="text-2xl font-extrabold tracking-tight text-ink md:text-[28px]">Help</h1>
        <p className="mt-1 text-sm text-ink-soft">Frequently asked questions and how requests move from raised to resolved.</p>
      </div>

      <div className="grid gap-5 lg:grid-cols-[300px_minmax(0,1fr)]">
        <nav className="grid content-start gap-2 lg:sticky lg:top-20" aria-label="Help topics">
          {ARTICLES.map((article, index) => {
            const ItemIcon = article.icon
            const isActive = index === open
            return (
              <button
                key={article.title}
                type="button"
                onClick={() => setOpen(index)}
                className={`flex items-center gap-3 rounded-card border px-4 py-3 text-left transition ${
                  isActive
                    ? 'border-[#A78BFA] bg-brand-soft text-brand shadow-[0_10px_24px_-14px_rgba(109,40,217,.5)]'
                    : 'border-line bg-card text-ink hover:border-[#A78BFA] hover:bg-brand-soft-2'
                }`}
                aria-current={isActive ? 'true' : undefined}
              >
                <ItemIcon size={18} />
                <span className="text-sm font-bold">{article.title}</span>
              </button>
            )
          })}
        </nav>

        <article className="rounded-card border border-line bg-card p-6 shadow-[0_12px_30px_-18px_rgba(26,23,48,.16)]">
          <div className="mb-4 flex items-center gap-3">
            <span className="grid size-11 place-items-center rounded-xl bg-brand-soft text-brand">
              <Icon size={20} />
            </span>
            <h2 className="text-lg font-extrabold text-ink">{active.title}</h2>
          </div>
          <div className="grid gap-3">
            {active.body.map((paragraph) => (
              <p key={paragraph.slice(0, 24)} className="text-sm leading-relaxed text-ink-soft">
                {paragraph}
              </p>
            ))}
          </div>
        </article>
      </div>
    </section>
  )
}
