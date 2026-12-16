import { axiosClient } from './axiosClient'
import type { Priority, TicketStatus } from '@helpdesk/shared'

interface Envelope<T> { success: true; data: T }

export interface DashboardMetrics {
  total: number
  open: number
  resolved: number
  late: number
  byStatus: Record<string, number>
  workload: Record<string, number>
}

export interface HomeDashboard {
  metrics: { label: string; value: number }[]
  attention: { id: string; number: string; title: string; status: TicketStatus } | null
  recentTickets: {
    id: string
    number: string
    title: string
    status: TicketStatus
    priority: Priority
    assignee?: string
    updatedAt: string
  }[]
}

export const dashboardApi = {
  get: async () => (await axiosClient.get<Envelope<DashboardMetrics>>('/dashboard')).data.data,
  home: async () => (await axiosClient.get<Envelope<HomeDashboard>>('/dashboard/home')).data.data,
  csv: async () => {
    const response = await axiosClient.get<Blob>('/dashboard/export', { responseType: 'blob' })
    return response.data
  },
}
