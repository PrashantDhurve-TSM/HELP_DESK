import { cardClass } from './styles'

export function LoadingState({ rows = 3 }: { rows?: number }) {
  return (
    <div className={`${cardClass} grid gap-3`} role="status" aria-label="Loading">
      <span className="sr-only">Loading...</span>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center justify-between gap-4 py-1.5">
          <div className="h-4 w-2/3 animate-pulse rounded-lg bg-[#ECE8F7] motion-reduce:animate-none" />
          <div className="h-4 w-20 animate-pulse rounded-full bg-[#F1EEFA] motion-reduce:animate-none" />
        </div>
      ))}
    </div>
  )
}
