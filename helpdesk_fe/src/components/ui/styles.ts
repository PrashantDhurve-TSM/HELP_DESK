// Shared class fragments. Values mirror the @theme tokens in index.css so
// every page pulls from one design system instead of raw hex per page.
export const pageClass = 'mx-auto max-w-[1280px] px-4 py-7 md:px-8'

export const cardClass =
  'rounded-card border border-line bg-card p-5 shadow-[0_12px_30px_-18px_rgba(26,23,48,.16)] md:p-6'

export const interactiveCardClass =
  'rounded-card border border-line bg-card p-5 shadow-[0_12px_30px_-18px_rgba(26,23,48,.16)] transition duration-200 hover:-translate-y-0.5 hover:border-[#A78BFA] hover:shadow-[0_16px_34px_-18px_rgba(109,40,217,.25)] motion-reduce:transition-none motion-reduce:hover:translate-y-0'

export const inputClass =
  'min-h-11 w-full rounded-control border border-line-strong bg-card px-3.5 py-2 text-sm text-ink placeholder:text-ink-faint transition focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/15'

export const primaryButtonClass =
  'inline-flex items-center justify-center gap-2 rounded-control bg-brand px-4 py-2.5 text-sm font-bold text-white transition hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-55'

export const secondaryButtonClass =
  'inline-flex items-center justify-center gap-2 rounded-control border border-line-strong bg-card px-4 py-2.5 text-sm font-bold text-ink transition hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-55'

export const dangerButtonClass =
  'inline-flex items-center justify-center gap-2 rounded-control border border-[#F3C2C5] bg-danger-soft px-4 py-2.5 text-sm font-bold text-danger transition hover:bg-[#F9DDE0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-55'

export const tableWrapClass =
  'overflow-x-auto rounded-card border border-line bg-card shadow-[0_12px_30px_-18px_rgba(26,23,48,.16)]'

export const tableClass = 'w-full border-collapse text-left'

export const thClass =
  'border-b border-line bg-surface/60 px-5 py-3.5 text-xs font-bold uppercase tracking-wider text-ink-soft'

export const tdClass =
  'border-b border-line-soft px-5 py-3.5 text-sm text-ink align-middle'
