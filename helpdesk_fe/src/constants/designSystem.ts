// Single source of truth for every colour the UI uses (Phase 4 spec).
// All values mirror the @theme tokens in index.css so tokens stay in one place.
import { Priority, SlaState, TicketStatus } from '@helpdesk/shared'

export interface Swatch {
  /** background */ bg: string
  /** foreground text */ fg: string
  /** accent dot / border */ dot: string
}

// Semantic state families used across SLA + status.
export const slaSwatches: Record<SlaState, Swatch> = {
  [SlaState.ON_TRACK]: { bg: '#E1F5E9', fg: '#13713F', dot: '#16A34A' }, // On track = green
  [SlaState.DUE_SOON]: { bg: '#FDF0D8', fg: '#94530A', dot: '#D97706' }, // Due soon = orange
  [SlaState.LATE]: { bg: '#FDE8E9', fg: '#B4232A', dot: '#DC2626' },     // Late = red
}

// Waiting / on-hold show as paused (grey), not late.
export const pausedSwatch: Swatch = { bg: '#ECEFF6', fg: '#4C5573', dot: '#8A93AD' }

export const statusSwatches: Record<TicketStatus, Swatch> = {
  [TicketStatus.NEW]: { bg: '#F3EEFF', fg: '#6D28D9', dot: '#6D28D9' },
  [TicketStatus.PENDING_APPROVAL]: { bg: '#FDF0D8', fg: '#94530A', dot: '#D97706' },
  [TicketStatus.OPEN]: { bg: '#E0F2FA', fg: '#05658F', dot: '#0284C7' },
  [TicketStatus.IN_PROGRESS]: { bg: '#E0F2FA', fg: '#05658F', dot: '#0284C7' },
  [TicketStatus.WAITING_ON_REQUESTER]: { bg: '#FDF0D8', fg: '#94530A', dot: '#D97706' },
  [TicketStatus.ON_HOLD]: { bg: '#ECEFF6', fg: '#4C5573', dot: '#8A93AD' },
  [TicketStatus.RESOLVED]: { bg: '#E1F5E9', fg: '#13713F', dot: '#16A34A' },
  [TicketStatus.CLOSED]: { bg: '#ECEFF6', fg: '#4C5573', dot: '#8A93AD' },
  [TicketStatus.REJECTED]: { bg: '#FDE8E9', fg: '#B4232A', dot: '#DC2626' },
  [TicketStatus.CANCELLED]: { bg: '#ECEFF6', fg: '#4C5573', dot: '#8A93AD' },
  [TicketStatus.REOPENED]: { bg: '#F3EEFF', fg: '#6D28D9', dot: '#6D28D9' },
}

export const prioritySwatches: Record<Priority, Swatch> = {
  [Priority.LOW]: { bg: '#ECEFF6', fg: '#4C5573', dot: '#8A93AD' },
  [Priority.MEDIUM]: { bg: '#F3EEFF', fg: '#6D28D9', dot: '#6D28D9' },
  [Priority.HIGH]: { bg: '#FDF0D8', fg: '#94530A', dot: '#D97706' },
  [Priority.URGENT]: { bg: '#FDE8E9', fg: '#B4232A', dot: '#DC2626' },
}

// Role families so the users table badges pull from the one colour source.
export const roleSwatches: Record<string, Swatch> = {
  EMPLOYEE: { bg: '#ECEFF6', fg: '#4C5573', dot: '#8A93AD' },
  AGENT: { bg: '#E0F2FA', fg: '#05658F', dot: '#0284C7' },
  TEAM_LEAD: { bg: '#F3EEFF', fg: '#6D28D9', dot: '#6D28D9' },
  ADMIN: { bg: '#FDE8E9', fg: '#B4232A', dot: '#DC2626' },
  SYSTEM: { bg: '#ECEFF6', fg: '#4C5573', dot: '#8A93AD' },
}

export const brand = {
  violet: '#6D28D9',
  violetHover: '#5B21B6',
  ink: '#1A1730',
  surface: '#F6F6FB',
  card: '#FFFFFF',
  line: '#ECEAF4',
}
