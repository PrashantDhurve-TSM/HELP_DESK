import { axiosClient } from './axiosClient'
import type { TicketView } from './types'

interface Envelope<T> { success: true; data: T }

export interface ApprovalLinkInfo {
  usable: boolean
  reason?: string
  ticket: { id: string; number: string; title: string; status: string; priority: string } | null
}

export const approvalsApi = {
  list: async () => (await axiosClient.get<Envelope<TicketView[]>>('/approvals')).data.data,
  // Q5: signed single-use approval link — no auth needed, the JWT is the token.
  linkInfo: async (token: string) =>
    (await axiosClient.get<Envelope<ApprovalLinkInfo>>(`/approvals/link?token=${encodeURIComponent(token)}`)).data.data,
  linkDecide: async (token: string, action: 'approve' | 'reject', comment?: string) =>
    (await axiosClient.post<Envelope<unknown>>(`/approvals/link`, { token, action, comment })).data.data,
}
