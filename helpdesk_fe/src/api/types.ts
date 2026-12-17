import type { PeopleAffectedScope, Priority, Role, SlaState, TicketStatus, WorkCapability } from '@helpdesk/shared'

export interface ApiList<T> {
  items: T[]
  meta: { page: number; limit: number; total: number }
}

export interface UserView {
  _id: string
  name: string
  email: string
  role: Role
  team?: string
  department?: string
  manager?: string
  office?: string
  phone?: string
  isActive: boolean
}

export interface TeamView {
  _id: string
  name: string
  lead?: string
  defaultAssignee?: string
  members: string[]
  isActive: boolean
  /** Q8: per-team Teams channel; empty = fall back to the global webhook. */
  webhookUrl?: string
}

export interface CategoryView {
  _id: string
  name: string
  slug: string
  description?: string
  defaultTeam: string
  extraQuestions: { key: string; label: string; required: boolean }[]
  isActive: boolean
}

export interface SettingsView {
  slaRules: { priority: Priority; firstReplyMinutes: number; solveMinutes: number }[]
  dueSoonPercent: number
  /** Q6: days before the 7-day waiting auto-close that a warning is sent. */
  autoCloseWarnDays?: number
  offices: {
    name: string
    timeZone: string
    workingDays: number[]
    startTime: string
    endTime: string
    holidays: string[]
  }[]
}

export interface TicketView {
  _id: string
  id: string
  number: string
  title: string
  description: string
  category: string
  answers?: { key: string; answer: string }[]
  requester: string
  team: string
  approver?: string
  assignee?: string
  status: TicketStatus
  priority: Priority
  peopleAffected: PeopleAffectedScope
  canStillWork: WorkCapability | boolean
  slaState?: SlaState
  createdAt?: string
  updatedAt?: string
  slaStartAt?: string
  firstReplyDueAt?: string
  solveDueAt?: string
  pausedAt?: string
  resolution?: { reason: string; note: string; at: string }
  rating?: { stars: number; comment?: string }
  rejectionComment?: string
  reopenCount: number
  events: { type: string; from?: string; to?: string; meta: Record<string, unknown>; createdAt: string }[]
  /** Approval-inbox rows carry display names; ticket rows do not. */
  requesterName?: string
  teamName?: string
  assigneeName?: string
  approverName?: string
  categoryName?: string
}

export interface CommentView {
  _id: string
  ticket: string
  author: string
  type: string
  text: string
  createdAt: string
}

export interface AttachmentView {
  _id: string
  ticket: string
  fileName: string
  size: number
  mimeType: string
  createdAt: string
}

export interface NotificationView {
  _id: string
  type: string
  ticket: string
  message: string
  isRead: boolean
  createdAt: string
}
