import { axiosClient } from './axiosClient'
import type { ApiList, UserView } from './types'

interface Envelope<T> { success: true; data: T }

export interface UserQuery {
  page?: number
  limit?: number
  search?: string
  role?: string
  isActive?: boolean
}

export const usersApi = {
  // Server-side filters (search/role/status) keep the table fast at scale.
  list: async (query: UserQuery = {}) =>
    (await axiosClient.get<Envelope<ApiList<UserView>>>('/users', { params: query })).data.data,
  create: async (body: Record<string, unknown>) =>
    (await axiosClient.post<Envelope<UserView>>('/users', body)).data.data,
  update: async (id: string, body: Record<string, unknown>) =>
    (await axiosClient.patch<Envelope<UserView>>(`/users/${id}`, body)).data.data,
  setActive: async (id: string, isActive: boolean) =>
    (await axiosClient.patch<Envelope<UserView>>(`/users/${id}/status`, { isActive })).data.data,
}
