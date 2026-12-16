import { axiosClient } from './axiosClient'
import type { ApiList, AttachmentView, CommentView, TicketView } from './types'

interface Envelope<T> { success: true; data: T }

export interface TicketQuery {
  page?: number
  limit?: number
  search?: string
  status?: string
  priority?: string
  category?: string
  sort?: string
}

export const ticketsApi = {
  list: async (query: TicketQuery = {}) => {
    const response = await axiosClient.get<Envelope<ApiList<TicketView>>>('/tickets', { params: query })
    return response.data.data
  },
  create: async (body: Record<string, unknown>) =>
    (await axiosClient.post<Envelope<TicketView>>('/tickets', body, {
      headers: { 'Idempotency-Key': crypto.randomUUID() },
    })).data.data,
  get: async (id: string) =>
    (await axiosClient.get<Envelope<TicketView>>(`/tickets/${id}`)).data.data,
  update: async (id: string, body: Record<string, unknown>) =>
    (await axiosClient.patch<Envelope<TicketView>>(`/tickets/${id}`, body)).data.data,
  action: async (id: string, action: string, body?: Record<string, unknown>) =>
    (await axiosClient.post<Envelope<TicketView>>(`/tickets/${id}/${action}`, body)).data.data,
  comment: async (id: string, action: string, body: Record<string, unknown>) =>
    (await axiosClient.post<Envelope<CommentView>>(`/tickets/${id}/${action}`, body)).data.data,
  comments: async (id: string) =>
    (await axiosClient.get<Envelope<CommentView[]>>(`/tickets/${id}/comments`)).data.data,
  uploadAttachments: async (id: string, files: File[]) => {
    const formData = new FormData()
    files.forEach((file) => formData.append('files', file))
    return (await axiosClient.post<Envelope<AttachmentView[]>>(`/tickets/${id}/attachments`, formData)).data.data
  },
  attachments: async (id: string) =>
    (await axiosClient.get<Envelope<AttachmentView[]>>(`/tickets/${id}/attachments`)).data.data,
  downloadAttachment: async (id: string) =>
    (await axiosClient.get<Blob>(`/attachments/${id}`, { responseType: 'blob' })).data,
}
