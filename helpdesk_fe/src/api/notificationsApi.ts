import { axiosClient } from './axiosClient'
import type { NotificationView } from './types'

interface Envelope<T> { success: true; data: T }

export const notificationsApi = {
  list: async () => (await axiosClient.get<Envelope<NotificationView[]>>('/notifications')).data.data,
  read: async (ids: string[]) =>
    (await axiosClient.patch<Envelope<unknown>>('/notifications/read', { ids })).data.data,
}
