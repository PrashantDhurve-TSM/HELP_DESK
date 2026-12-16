import { Link } from 'react-router-dom'
import { cardClass, pageClass, primaryButtonClass } from '../../../components/ui/styles'

export function ForbiddenPage() {
  return (
    <section className={`${pageClass} grid min-h-[65vh] place-items-center`}>
      <div className={`${cardClass} max-w-md p-8 text-center`}>
        <h1 className="text-2xl font-extrabold tracking-tight text-[#1A1730]">Access denied</h1>
        <p className="mt-2 text-sm text-[#5B6481]">You do not have permission to view this page.</p>
        <div className="mt-5 flex justify-center">
          <Link to="/home" className={primaryButtonClass}>
            Back to home
          </Link>
        </div>
      </div>
    </section>
  )
}
