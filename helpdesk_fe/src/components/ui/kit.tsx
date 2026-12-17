// Reusable building blocks (Phase 4 spec). Built once, composed by pages so
// no page carries design logic of its own.
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { AlertTriangle, Check, ChevronsUpDown, Inbox, Star, X } from 'lucide-react'
import { SlaState } from '@helpdesk/shared'
import { slaSwatches, pausedSwatch, type Swatch } from '../../constants/designSystem'

/* ── Badge (colour family driven by design tokens) ─────────────────── */
export function Badge({ swatch, label, dot = true }: { swatch: Swatch; label: string; dot?: boolean }) {
  return (
    <span
      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-xs font-bold"
      style={{ background: swatch.bg, color: swatch.fg }}
    >
      {dot && <span className="size-1.5 rounded-full" style={{ background: swatch.dot }} />}
      {label}
    </span>
  )
}

export function SlaBadge({ state, paused }: { state?: SlaState; paused?: boolean }) {
  const swatch = paused ? pausedSwatch : state ? slaSwatches[state] : pausedSwatch
  const label = paused ? 'Paused' : state === SlaState.ON_TRACK ? 'On track' : state === SlaState.DUE_SOON ? 'Due soon' : state === SlaState.LATE ? 'Late' : 'Not started'
  return <Badge swatch={swatch} label={label} />
}

/* ── Modal + ConfirmDialog ──────────────────────────────────────────── */
export function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  useEffect(() => {
    if (!open) return
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-4" role="dialog" aria-label={title}>
      <div className="fixed inset-0 bg-[#15132B]/45 backdrop-blur-[2px]" onClick={onClose} aria-hidden />
      <div className="relative w-full max-w-md rounded-card border border-line bg-card p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <h2 className="text-base font-bold text-ink">{title}</h2>
          <button
            type="button"
            className="grid size-8 shrink-0 place-items-center rounded-lg text-ink-soft transition hover:bg-surface hover:text-ink"
            onClick={onClose}
            aria-label="Close dialog"
          >
            <X size={16} />
          </button>
        </div>
        <div className="mt-3">{children}</div>
      </div>
    </div>
  )
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  danger = false,
  busy = false,
  onConfirm,
  onCancel,
}: {
  open: boolean
  title: string
  message: string
  confirmLabel?: string
  danger?: boolean
  busy?: boolean
  onConfirm: () => void
  onCancel: () => void
}) {
  return (
    <Modal open={open} onClose={() => !busy && onCancel()} title={title}>
      <p className="text-sm leading-relaxed text-ink-soft">{message}</p>
      <div className="mt-5 flex justify-end gap-2">
        <button
          type="button"
          className="inline-flex items-center rounded-control border border-line-strong bg-card px-3.5 py-2 text-sm font-bold text-ink transition hover:bg-surface"
          onClick={onCancel}
          disabled={busy}
        >
          Cancel
        </button>
        <button
          type="button"
          className={`inline-flex items-center gap-1.5 rounded-control px-3.5 py-2 text-sm font-bold text-white transition ${
            danger ? 'bg-danger hover:bg-[#8E1B22]' : 'bg-brand hover:bg-brand-hover'
          } disabled:opacity-55`}
          onClick={onConfirm}
          disabled={busy}
        >
          {busy ? 'Working…' : confirmLabel}
        </button>
      </div>
    </Modal>
  )
}

/* ── StarRating ─────────────────────────────────────────────────────── */
export function StarRating({ value, onChange, readOnly = false, size = 22 }: { value: number; onChange?: (v: number) => void; readOnly?: boolean; size?: number }) {
  const [hover, setHover] = useState(0)
  const active = hover || value
  return (
    <div className="inline-flex items-center gap-1" role={readOnly ? undefined : 'radiogroup'} aria-label="Rating">
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= active
        const starEl = (
          <Star
            size={size}
            className={filled ? 'text-[#F59E0B] drop-shadow-sm' : 'text-[#D8D4E4]'}
            fill={filled ? 'currentColor' : 'none'}
            strokeWidth={1.5}
          />
        )
        if (readOnly) return <span key={star}>{starEl}</span>
        return (
          <button
            key={star}
            type="button"
            role="radio"
            aria-checked={value === star}
            aria-label={`${star} star${star > 1 ? 's' : ''}`}
            className="rounded p-0.5 transition hover:scale-110 focus-visible:outline-none"
            onMouseEnter={() => setHover(star)}
            onMouseLeave={() => setHover(0)}
            onClick={() => onChange?.(star)}
          >
            {starEl}
          </button>
        )
      })}
    </div>
  )
}

/* ── Stepper (workflow progress) ────────────────────────────────────── */
export function Stepper({ steps, current }: { steps: string[]; current: number }) {
  return (
    <ol className="flex items-center gap-0" aria-label="Progress">
      {steps.map((label, index) => {
        const done = index < current
        const active = index === current
        return (
          <li key={label} className="flex min-w-0 flex-1 items-center">
            <span className="flex min-w-0 flex-col items-center gap-1.5">
              <span
                className={`grid size-7 place-items-center rounded-full text-[11px] font-extrabold transition ${
                  done ? 'bg-brand text-white' : active ? 'border-2 border-brand bg-brand-soft text-brand' : 'border border-line bg-card text-ink-faint'
                }`}
              >
                {done ? <Check size={13} /> : index + 1}
              </span>
              <span className={`whitespace-nowrap text-[11px] font-bold ${active ? 'text-brand' : done ? 'text-ink' : 'text-ink-faint'}`}>
                {label}
              </span>
            </span>
            {index < steps.length - 1 && (
              <span className={`mx-2 h-0.5 flex-1 rounded-full ${index < current ? 'bg-brand' : 'bg-line'}`} aria-hidden />
            )}
          </li>
        )
      })}
    </ol>
  )
}

/* ── DataTable with sorting + pagination ───────────────────────────── */
export interface Column<T> {
  key: string
  header: string
  sortValue?: (row: T) => string | number
  render: (row: T) => ReactNode
  className?: string
}

export function DataTable<T>(props: {
  columns: Column<T>[]
  rows: T[]
  rowKey: (row: T) => string
  sortKey?: string
  sortDir?: 'asc' | 'desc'
  onSort?: (key: string, dir: 'asc' | 'desc') => void
  page: number
  pages: number
  onPage: (page: number) => void
  rowClassName?: (row: T) => string
}) {
  const { columns, rows, rowKey, sortKey, sortDir, onSort, page, pages, onPage, rowClassName } = props
  return (
    <div className="overflow-x-auto rounded-card border border-line bg-card shadow-sm">
      <table className="w-full border-collapse text-left">
        <thead>
          <tr>
            {columns.map((col) => {
              const sortable = Boolean(col.sortValue && onSort)
              const active = sortKey === col.key
              return (
                <th key={col.key} className="border-b border-line bg-surface/60 px-4 py-3 text-xs font-bold uppercase tracking-wider text-ink-soft">
                  {sortable ? (
                    <button
                      type="button"
                      className={`inline-flex items-center gap-1 rounded transition hover:text-brand ${active ? 'text-brand' : ''}`}
                      onClick={() => onSort?.(col.key, active && sortDir === 'desc' ? 'asc' : 'desc')}
                    >
                      {col.header}
                      <ChevronsUpDown size={12} />
                    </button>
                  ) : (
                    col.header
                  )}
                </th>
              )
            })}
          </tr>
        </thead>
        <tbody className="divide-y divide-line-soft">
          {rows.map((row) => (
            <tr key={rowKey(row)} className={`transition hover:bg-brand-soft-2/60 ${rowClassName?.(row) ?? ''}`}>
              {columns.map((col) => (
                <td key={col.key} className={`px-4 py-3.5 align-middle text-sm ${col.className ?? ''}`}>
                  {col.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {pages > 1 && (
        <div className="flex items-center justify-between border-t border-line px-4 py-3">
          <span className="text-xs font-semibold text-ink-faint">
            Page {page} of {pages}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              className="rounded-control border border-line-strong px-3 py-1.5 text-xs font-bold text-ink transition hover:bg-surface disabled:opacity-40"
              disabled={page <= 1}
              onClick={() => onPage(page - 1)}
            >
              Previous
            </button>
            <button
              type="button"
              className="rounded-control border border-line-strong px-3 py-1.5 text-xs font-bold text-ink transition hover:bg-surface disabled:opacity-40"
              disabled={page >= pages}
              onClick={() => onPage(page + 1)}
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

/* ── FilterBar ──────────────────────────────────────────────────────── */
export function FilterBar({ children }: { children: ReactNode }) {
  return (
    <div className="mb-4 grid gap-3 rounded-card border border-line bg-card p-3.5 shadow-sm sm:grid-cols-2 lg:grid-cols-4">
      {children}
    </div>
  )
}

/* ── Toasts ─────────────────────────────────────────────────────────── */
interface ToastItem {
  id: number
  tone: 'success' | 'error' | 'info'
  message: string
}
interface ToastContextValue {
  toast: (message: string, tone?: ToastItem['tone']) => void
}
const ToastContext = createContext<ToastContextValue>({ toast: () => undefined })
export const useToast = () => useContext(ToastContext)

export function ToasterProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])
  const idRef = useMemo(() => ({ value: 0 }), [])

  const toast = useCallback(
    (message: string, tone: ToastItem['tone'] = 'info') => {
      const id = ++idRef.value
      setItems((current) => [...current, { id, tone, message }])
      window.setTimeout(() => setItems((current) => current.filter((item) => item.id !== id)), 4200)
    },
    [idRef],
  )

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div className="fixed bottom-20 right-4 z-[60] grid w-80 gap-2 md:bottom-4" aria-live="polite">
        {items.map((item) => (
          <div
            key={item.id}
            className={`flex items-start gap-2.5 rounded-card border px-4 py-3 text-sm font-semibold shadow-lg ${
              item.tone === 'success'
                ? 'border-[#BFE5CB] bg-success-soft text-success'
                : item.tone === 'error'
                  ? 'border-[#F3C2C5] bg-danger-soft text-danger'
                  : 'border-line bg-card text-ink'
            }`}
          >
            {item.tone === 'success' ? <Check size={15} /> : item.tone === 'error' ? <AlertTriangle size={15} /> : <Inbox size={15} />}
            <span className="flex-1">{item.message}</span>
            <button type="button" className="opacity-60 transition hover:opacity-100" onClick={() => setItems((c) => c.filter((i) => i.id !== item.id))} aria-label="Dismiss">
              <X size={13} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

/* ── Empty state ────────────────────────────────────────────────────── */
export function EmptyState({ title, message, action }: { title: string; message: string; action?: ReactNode }) {
  return (
    <div className="grid place-items-center rounded-card border border-line bg-card px-6 py-12 text-center shadow-sm">
      <span className="grid size-12 place-items-center rounded-2xl bg-brand-soft text-brand">
        <Inbox size={20} />
      </span>
      <h3 className="mt-3 text-base font-bold text-ink">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-ink-soft">{message}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

/* ── Skeleton ───────────────────────────────────────────────────────── */
export function Skeleton({ rows = 4, height = 'h-11' }: { rows?: number; height?: string }) {
  return (
    <div className="grid gap-3" role="status" aria-label="Loading">
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className={`${height} w-full animate-pulse rounded-xl bg-[#ECE8F7]`} />
      ))}
    </div>
  )
}

/* ── Metric card (dashboards) ───────────────────────────────────────── */
export function MetricCard({
  label,
  value,
  hint,
  tone = 'default',
  icon,
}: {
  label: string
  value: string | number
  hint?: string
  tone?: 'default' | 'success' | 'warn' | 'danger' | 'brand'
  icon?: ReactNode
}) {
  const tones = {
    default: 'text-ink',
    success: 'text-success',
    warn: 'text-warn',
    danger: 'text-danger',
    brand: 'text-brand',
  }
  return (
    <div className="rounded-card border border-line bg-card p-4.5 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-bold uppercase tracking-wider text-ink-faint">{label}</p>
        {icon && (
          <span className="grid size-8 place-items-center rounded-lg bg-brand-soft text-brand">{icon}</span>
        )}
      </div>
      <p className={`mt-1.5 text-3xl font-extrabold tabular-nums ${tones[tone]}`}>{value}</p>
      {hint && <p className="mt-1 text-xs font-medium text-ink-soft">{hint}</p>}
    </div>
  )
}
