import { isRouteErrorResponse, Link, useRouteError } from 'react-router-dom'
import { cardClass, pageClass, primaryButtonClass } from '../../../components/ui/styles'

export function RouteErrorPage() {
  const error = useRouteError()

  return (
    <main className={`${pageClass} grid min-h-[65vh] place-items-center`}>
      <section className={`${cardClass} w-full max-w-xl`}>
        <p className="text-xs font-extrabold uppercase tracking-wider text-danger">Page error</p>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-ink">This page couldn’t load</h1>
        <p className="mt-2 text-sm text-ink-soft">The page stopped because of this error:</p>
        <p className="mt-3 break-words rounded-control border border-[#F3C2C5] bg-danger-soft px-3.5 py-3 text-sm font-semibold text-danger" role="alert">
          {getErrorCause(error)}
        </p>
        <Link to="/home" className={`${primaryButtonClass} mt-5`}>
          Return to home
        </Link>
      </section>
    </main>
  )
}

function getErrorCause(error: unknown): string {
  if (error instanceof Error && error.message) return error.message
  if (isRouteErrorResponse(error)) {
    if (typeof error.data === 'string') return error.data
    if (
      typeof error.data === 'object' &&
      error.data !== null &&
      'message' in error.data &&
      typeof error.data.message === 'string'
    ) {
      return error.data.message
    }
    return error.statusText || `Request failed with status ${error.status}.`
  }
  return typeof error === 'string' ? error : 'An unexpected error occurred.'
}
