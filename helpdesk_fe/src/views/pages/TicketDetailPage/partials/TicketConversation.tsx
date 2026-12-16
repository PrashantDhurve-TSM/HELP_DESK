import { useState, type FormEvent } from 'react'
import { getAvailableActions, TicketStatus, type TicketAction } from '@helpdesk/shared'
import { ticketsApi } from '../../../../api/ticketsApi'
import type { CommentView, TicketView } from '../../../../api/types'
import { useAuth } from '../../../../hooks/useAuth'
import { LoadingState } from '../../../../components/ui/LoadingState'
import { ErrorState } from '../../../../components/ui/ErrorState'
import { cardClass, inputClass, primaryButtonClass } from '../../../../components/ui/styles'

type ConversationAction = Extract<TicketAction, 'ask' | 'answer' | 'update' | 'reply' | 'note'>

const conversationActionOrder: ConversationAction[] = ['answer', 'ask', 'update', 'reply', 'note']

const composerMeta: Record<
  ConversationAction,
  {
    tabLabel: string
    submitLabel: string
    placeholder: string
    helper: string
    endpoint: 'info-requests' | 'answer' | 'updates' | 'reply' | 'notes'
  }
> = {
  answer: {
    tabLabel: 'Answer question',
    submitLabel: 'Submit answer',
    placeholder: 'Write your answer...',
    helper: 'Sends your answer and returns the request to active handling.',
    endpoint: 'answer',
  },
  ask: {
    tabLabel: 'Ask question',
    submitLabel: 'Send question',
    placeholder: 'Ask a question for the requester...',
    helper: 'Pauses the SLA timer until the requester responds.',
    endpoint: 'info-requests',
  },
  update: {
    tabLabel: 'Post update',
    submitLabel: 'Post update',
    placeholder: 'Share an update with the requester...',
    helper: 'Visible in the public conversation.',
    endpoint: 'updates',
  },
  reply: {
    tabLabel: 'Reply',
    submitLabel: 'Send reply',
    placeholder: 'Write a reply...',
    helper: 'Sends a message to the support team.',
    endpoint: 'reply',
  },
  note: {
    tabLabel: 'Private note',
    submitLabel: 'Save note',
    placeholder: 'Write an internal staff note...',
    helper: 'Visible to staff only.',
    endpoint: 'notes',
  },
}

interface TicketConversationProps {
  ticket: TicketView
  comments: CommentView[] | undefined
  isLoading: boolean
  error: unknown
  refresh: () => Promise<unknown>
}

export function TicketConversation({
  ticket,
  comments,
  isLoading,
  error,
  refresh,
}: TicketConversationProps) {
  const { user } = useAuth()
  const [text, setText] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [submitSuccess, setSubmitSuccess] = useState('')

  const availableConversationActions: ConversationAction[] = user
    ? getAvailableActions(
        {
          requesterId: ticket.requester,
          teamId: ticket.team,
          assigneeId: ticket.assignee,
          approverId: ticket.approver,
          status: ticket.status,
          resolutionAt: ticket.resolution?.at,
        },
        { id: user.id, role: user.role, teamId: user.teamId },
      ).filter((item): item is ConversationAction =>
        conversationActionOrder.includes(item as ConversationAction),
      )
    : []

  const orderedActions = conversationActionOrder.filter((item) =>
    availableConversationActions.includes(item),
  )

  const [mode, setMode] = useState<ConversationAction | null>(orderedActions[0] ?? null)
  const activeMode = mode && orderedActions.includes(mode) ? mode : orderedActions[0] ?? null
  const activeMeta = activeMode ? composerMeta[activeMode] : null

  const latestQuestion =
    ticket.status === TicketStatus.WAITING_ON_REQUESTER && comments?.length
      ? [...comments].reverse().find((item) => item.type.toUpperCase().includes('INFO_REQUEST'))
      : undefined

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!activeMode || !activeMeta) return
    const trimmed = text.trim()
    if (!trimmed) return

    setSubmitError('')
    setSubmitSuccess('')
    setIsSubmitting(true)
    try {
      await ticketsApi.comment(ticket.id, activeMeta.endpoint, { text: trimmed })
      setText('')
      setSubmitSuccess(`${activeMeta.tabLabel} sent.`)
      await refresh()
    } catch (requestError) {
      setSubmitError(requestError instanceof Error ? requestError.message : 'Could not send message.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section className={cardClass}>
      <h2 className="text-base font-extrabold text-[#1A1730]">Conversation</h2>

      {latestQuestion && (
        <div className="mt-3 rounded-xl border border-[#F59E0B]/35 bg-[#FDF0D8] px-4 py-3 text-sm">
          <span className="block text-xs font-bold text-[#94530A]">Question from support</span>
          <p className="mt-1 whitespace-pre-wrap text-[#1A1730]">{latestQuestion.text}</p>
        </div>
      )}

      {isLoading && <div className="mt-3"><LoadingState rows={2} /></div>}
      {Boolean(error) && <div className="mt-3"><ErrorState message="Could not load comments." /></div>}

      {comments && comments.length > 0 ? (
        <div className="mt-4 divide-y divide-[#F2F0F8]">
          {comments.map((comment) => {
            const upperType = comment.type.toUpperCase()
            const isNote = upperType.includes('NOTE')
            const isQuestion = upperType.includes('INFO_REQUEST')
            const label = isQuestion
              ? 'Question'
              : isNote
                ? 'Private note'
                : formatSentence(comment.type)

            return (
              <article
                className={`py-3.5 first:pt-0 last:pb-0 ${isNote ? 'rounded-xl bg-[#FFFBF2] px-3.5 py-3 my-2 border border-[#F59E0B]/25' : ''}`}
                key={comment._id}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${
                      isNote
                        ? 'bg-[#FDF0D8] text-[#94530A]'
                        : isQuestion
                          ? 'bg-[#F3EEFF] text-[#6D28D9]'
                          : 'bg-[#ECEFF6] text-[#4C5573]'
                    }`}
                  >
                    {label}
                  </span>
                  {comment.createdAt && (
                    <span className="text-xs text-[#8B91A7]">
                      {new Date(comment.createdAt).toLocaleString()}
                    </span>
                  )}
                </div>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[#1A1730]">{comment.text}</p>
              </article>
            )
          })}
        </div>
      ) : (
        !isLoading &&
        !error && <p className="mt-3 text-sm text-[#5B6481]">No messages yet.</p>
      )}

      {activeMode && activeMeta && (
        <form className="mt-5 grid gap-3 border-t border-[#F2F0F8] pt-4" onSubmit={handleSubmit}>
          {orderedActions.length > 1 && (
            <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Message type">
              {orderedActions.map((item) => {
                const meta = composerMeta[item]
                const active = item === activeMode
                return (
                  <button
                    key={item}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setMode(item)
                      setSubmitError('')
                      setSubmitSuccess('')
                    }}
                    className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                      active
                        ? 'bg-[#6D28D9] text-white'
                        : 'border border-[#E6E3F1] bg-white text-[#5B6481] hover:bg-[#F7F4FF] hover:text-[#1A1730]'
                    }`}
                  >
                    {meta.tabLabel}
                  </button>
                )
              })}
            </div>
          )}

          <textarea
            className={`${inputClass} min-h-[96px] py-2.5`}
            name="text"
            rows={3}
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder={activeMeta.placeholder}
            required
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-[#5B6481]">{activeMeta.helper}</span>
            <button
              className={primaryButtonClass}
              type="submit"
              disabled={isSubmitting || !text.trim()}
            >
              {isSubmitting ? 'Sending...' : activeMeta.submitLabel}
            </button>
          </div>

          {submitSuccess && (
            <p className="text-xs font-bold text-[#13713F]" role="status">
              {submitSuccess}
            </p>
          )}
          {submitError && (
            <p className="text-xs font-bold text-[#B4232A]" role="alert">
              {submitError}
            </p>
          )}
        </form>
      )}
    </section>
  )
}

function formatSentence(value: string): string {
  const text = value.replaceAll('_', ' ').toLowerCase()
  return text.charAt(0).toUpperCase() + text.slice(1)
}
