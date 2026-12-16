import { axiosClient } from './axiosClient'
import type { TicketView } from './types'

interface Envelope<T> { success: true; data: T }

export const approvalsApi = {
  list: async () => (await axiosClient.get<Envelope<TicketView[]>>('/approvals')).data.data,
}
