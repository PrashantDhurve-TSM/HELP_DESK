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

export interface DashboardStats {
  total: number
  open: number
  resolved: number
  late: number
  ticketsPerDay: { date: string; created: number }[]
  backlog: { label: string; count: number }[]
  sla: { met: number; missed: number; open: number; metPercent: number | null }
  avgRating: number | null
  ratedCount: number
}

export const dashboardApi = {
  get: async () => (await axiosClient.get<Envelope<DashboardMetrics>>('/dashboard')).data.data,
  stats: async () => (await axiosClient.get<Envelope<DashboardStats>>('/dashboard/stats')).data.data,
  home: async () => (await axiosClient.get<Envelope<HomeDashboard>>('/dashboard/home')).data.data,
  csv: async () => {
    const response = await axiosClient.get<Blob>('/dashboard/export', { responseType: 'blob' })
    return response.data
  },
}
