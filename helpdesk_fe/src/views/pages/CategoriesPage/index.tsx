import { categoriesApi } from '../../../api/categoriesApi'
import { useApi } from '../../../hooks/useApi'
import { PageHeader } from '../../../components/ui/PageHeader'
import { LoadingState } from '../../../components/ui/LoadingState'
import { EmptyState } from '../../../components/ui/EmptyState'
import { ErrorState } from '../../../components/ui/ErrorState'
import {
  dangerButtonClass,
  pageClass,
  secondaryButtonClass,
  tableClass,
  tableWrapClass,
  tdClass,
  thClass,
} from '../../../components/ui/styles'

export function CategoriesPage() {
  const { data, error, isLoading, mutate } = useApi('categories', categoriesApi.list)

  async function toggle(id: string, isActive: boolean) {
    await categoriesApi.update(id, { isActive: !isActive })
    await mutate()
  }

  return (
    <section className={pageClass}>
      <PageHeader title="Categories" description="Manage ticket routing categories." />

      {isLoading && <LoadingState />}
      {error && <ErrorState message="Could not load categories." />}
      {!isLoading && !error && !data?.length && <EmptyState message="No categories found." />}

      {data?.length ? (
        <div className={tableWrapClass}>
          <table className={tableClass}>
            <thead>
              <tr>
                {['Name', 'Slug', 'Description', 'Status', ''].map((heading) => (
                  <th className={thClass} key={heading || 'action'}>
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2F0F8]">
              {data.map((category) => (
                <tr key={category._id} className="transition hover:bg-[#FAF9FE]">
                  <td className={`${tdClass} font-semibold`}>{category.name}</td>
                  <td className={`${tdClass} font-mono text-xs text-[#5B6481]`}>{category.slug}</td>
                  <td className={`${tdClass} max-w-[320px] text-[#5B6481]`}>{category.description ?? '-'}</td>
                  <td className={tdClass}>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                        category.isActive ? 'bg-[#E1F5E9] text-[#13713F]' : 'bg-[#ECEFF6] text-[#4C5573]'
                      }`}
                    >
                      <span
                        className={`size-1.5 rounded-full ${category.isActive ? 'bg-[#16A34A]' : 'bg-[#8A93AD]'}`}
                      />
                      {category.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className={`${tdClass} text-right`}>
                    <button
                      className={category.isActive ? dangerButtonClass : secondaryButtonClass}
                      type="button"
                      onClick={() => void toggle(category._id, category.isActive)}
                    >
                      {category.isActive ? 'Disable' : 'Enable'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </section>
  )
}
