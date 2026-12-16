import { zodResolver } from '@hookform/resolvers/zod'
import { PeopleAffectedScope, ticketCreateSchema, WorkCapability, type TicketCreateInput } from '@helpdesk/shared'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { useState } from 'react'
import type { ApiError } from '../../../api/axiosClient'
import { categoriesApi } from '../../../api/categoriesApi'
import { ticketsApi } from '../../../api/ticketsApi'
import { useApi } from '../../../hooks/useApi'
import { PageHeader } from '../../../components/ui/PageHeader'
import { LoadingState } from '../../../components/ui/LoadingState'
import { ErrorState } from '../../../components/ui/ErrorState'
import {
  cardClass,
  inputClass,
  interactiveCardClass,
  pageClass,
  primaryButtonClass,
  secondaryButtonClass,
} from '../../../components/ui/styles'

export function NewRequestPage() {
  const navigate = useNavigate()
  const [selectedCategoryId, setSelectedCategoryId] = useState('')
  const [files, setFiles] = useState<File[]>([])
  const [uploadError, setUploadError] = useState('')
  const { data: categories, error, isLoading } = useApi('categories', categoriesApi.list)
  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<TicketCreateInput>({
    resolver: zodResolver(ticketCreateSchema),
    defaultValues: { answers: [], peopleAffected: PeopleAffectedScope.ONLY_ME, canStillWork: WorkCapability.YES },
  })

  async function submit(input: TicketCreateInput) {
    setUploadError('')
    try {
      const ticket = await ticketsApi.create(input)
      if (files.length) {
        await ticketsApi.uploadAttachments(ticket.id, files)
      }
      navigate(`/tickets/${ticket.id}`)
    } catch (submitError) {
      setUploadError((submitError as ApiError).message ?? 'Could not submit the request.')
    }
  }

  function selectFiles(selected: FileList | null) {
    const nextFiles = Array.from(selected ?? [])
    const invalid = nextFiles.find((file) => file.size > 10 * 1024 * 1024)
    if (invalid) {
      setUploadError(`${invalid.name} exceeds the 10 MB limit.`)
      setFiles([])
      return
    }
    setUploadError('')
    setFiles(nextFiles.slice(0, 5))
  }

  function selectCategory(id: string) {
    const category = categories?.find((item) => item._id === id)
    setSelectedCategoryId(id)
    setValue('categoryId', id)
    setValue('answers', category?.extraQuestions.map((question) => ({ key: question.key, answer: '' })) ?? [])
  }

  const selectedCategory = categories?.find((category) => category._id === selectedCategoryId)

  return (
    <section className={pageClass}>
      <PageHeader title="New request" description="Tell us what you need help with." />

      {isLoading && <LoadingState />}
      {error && <ErrorState message="Could not load categories." />}

      {categories && (
        <>
          {/* Clean 2-bar step progress matching TicketDetailPage */}
          <ol className="mb-6 grid grid-cols-2 gap-2.5" aria-label="Request steps">
            <li className="grid gap-1.5">
              <span className="h-[5px] w-full rounded-full bg-[#6D28D9]" />
              <span className="text-xs font-bold text-[#1A1730]">1. Choose category</span>
            </li>
            <li className="grid gap-1.5">
              <span
                className={`h-[5px] w-full rounded-full ${selectedCategory ? 'bg-[#6D28D9]' : 'bg-[#E5DCF8]'}`}
              />
              <span className={`text-xs ${selectedCategory ? 'font-bold text-[#1A1730]' : 'font-medium text-[#8B91A7]'}`}>
                2. Add details
              </span>
            </li>
          </ol>

          {!selectedCategory ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {categories.map((category) => (
                <button
                  className={`${interactiveCardClass} flex min-h-[160px] flex-col items-start gap-2.5 text-left`}
                  type="button"
                  key={category._id}
                  onClick={() => selectCategory(category._id)}
                >
                  <span className="grid size-11 place-items-center rounded-xl bg-[#F3EEFF] text-sm font-extrabold text-[#6D28D9]">
                    {category.name.slice(0, 2).toUpperCase()}
                  </span>
                  <strong className="text-base font-bold text-[#1A1730]">{category.name}</strong>
                  <small className="text-xs leading-relaxed text-[#5B6481]">
                    {category.description ?? 'Request help from the support team.'}
                  </small>
                </button>
              ))}
            </div>
          ) : (
            <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
              <form className={`${cardClass} grid gap-4`} onSubmit={handleSubmit(submit)}>
                <input type="hidden" {...register('categoryId')} />
                <h2 className="text-base font-extrabold text-[#1A1730]">Request details</h2>

                <label className="grid gap-1.5 text-sm font-bold text-[#1A1730]">
                  Short title
                  <input className={inputClass} {...register('title')} placeholder="What do you need help with?" />
                  {errors.title && <span className="text-xs font-semibold text-[#B4232A]">{errors.title.message}</span>}
                </label>

                <label className="grid gap-1.5 text-sm font-bold text-[#1A1730]">
                  Description
                  <textarea
                    className={`${inputClass} min-h-[120px] py-2.5`}
                    {...register('description')}
                    rows={5}
                    placeholder="What happened, where it happened, and what you have already tried."
                  />
                  {errors.description && (
                    <span className="text-xs font-semibold text-[#B4232A]">{errors.description.message}</span>
                  )}
                </label>

                {selectedCategory.extraQuestions.map((question, index) => (
                  <label className="grid gap-1.5 text-sm font-bold text-[#1A1730]" key={question.key}>
                    {question.label}
                    <input
                      className={inputClass}
                      {...register(`answers.${index}.answer`, { required: question.required })}
                    />
                    {errors.answers?.[index]?.answer && (
                      <span className="text-xs font-semibold text-[#B4232A]">This field is required.</span>
                    )}
                  </label>
                ))}

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="grid gap-1.5 text-sm font-bold text-[#1A1730]">
                    People affected
                    <select className={inputClass} {...register('peopleAffected')}>
                      <option value={PeopleAffectedScope.ONLY_ME}>Only me</option>
                      <option value={PeopleAffectedScope.MY_TEAM}>My team</option>
                      <option value={PeopleAffectedScope.WHOLE_OFFICE}>Whole office</option>
                    </select>
                    {errors.peopleAffected && (
                      <span className="text-xs font-semibold text-[#B4232A]">{errors.peopleAffected.message}</span>
                    )}
                  </label>

                  <label className="grid gap-1.5 text-sm font-bold text-[#1A1730]">
                    Can you still work?
                    <select className={inputClass} {...register('canStillWork')}>
                      <option value={WorkCapability.YES}>Yes</option>
                      <option value={WorkCapability.NO}>No</option>
                      <option value={WorkCapability.PARTIALLY}>Partially</option>
                    </select>
                    {errors.canStillWork && (
                      <span className="text-xs font-semibold text-[#B4232A]">{errors.canStillWork.message}</span>
                    )}
                  </label>
                </div>

                <label className="grid gap-1.5 text-sm font-bold text-[#1A1730]">
                  <span>
                    Attachments{' '}
                    <span className="font-normal text-[#5B6481]">(Images, PDF or logs, up to 10 MB each)</span>
                  </span>
                  <span className="rounded-xl border border-dashed border-[#D6CEE8] bg-[#FAF9FE] px-4 py-5 text-center font-normal text-[#5B6481]">
                    <input
                      className="block w-full cursor-pointer text-xs file:mr-3 file:rounded-lg file:border-0 file:bg-[#F3EEFF] file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-[#6D28D9]"
                      type="file"
                      accept="image/*,.pdf,.txt,.log"
                      multiple
                      onChange={(event) => selectFiles(event.target.files)}
                    />
                  </span>
                  {files.length > 0 && (
                    <small className="font-normal text-[#5B6481]">{files.map((file) => file.name).join(', ')}</small>
                  )}
                </label>

                {uploadError && (
                  <p className="text-xs font-bold text-[#B4232A]" role="alert">
                    {uploadError}
                  </p>
                )}

                <div className="flex justify-end gap-2.5 border-t border-[#F2F0F8] pt-4">
                  <button type="button" className={secondaryButtonClass} onClick={() => setSelectedCategoryId('')}>
                    Back
                  </button>
                  <button type="submit" className={primaryButtonClass} disabled={isSubmitting}>
                    {isSubmitting ? 'Submitting...' : 'Submit request'}
                  </button>
                </div>
              </form>

              <aside className="grid content-start gap-5">
                <section className={cardClass}>
                  <h2 className="text-base font-extrabold text-[#1A1730]">Category</h2>
                  <p className="mt-2 font-bold text-[#6D28D9]">{selectedCategory.name}</p>
                  <p className="mt-1 text-sm text-[#5B6481]">
                    {selectedCategory.description ?? 'Request help from the support team.'}
                  </p>
                  <button
                    type="button"
                    className={`${secondaryButtonClass} mt-4 w-full`}
                    onClick={() => setSelectedCategoryId('')}
                  >
                    Change category
                  </button>
                </section>
              </aside>
            </div>
          )}
        </>
      )}
    </section>
  )
}
