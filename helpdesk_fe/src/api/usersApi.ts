import { axiosClient } from './axiosClient'
import type { ApiList, UserView } from './types'

interface Envelope<T> { success: true; data: T }

export const usersApi = {
  list: async () => (await axiosClient.get<Envelope<ApiList<UserView>>>('/users')).data.data,
  create: async (body: Record<string, unknown>) =>
    (await axiosClient.post<Envelope<UserView>>('/users', body)).data.data,
  setActive: async (id: string, isActive: boolean) =>
    (await axiosClient.patch<Envelope<UserView>>(`/users/${id}/status`, { isActive })).data.data,
}
