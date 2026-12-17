import { axiosClient } from './axiosClient'
import type { CategoryView } from './types'

interface Envelope<T> { success: true; data: T }

export const categoriesApi = {
  list: async () => (await axiosClient.get<Envelope<CategoryView[]>>('/categories')).data.data,
  // Admin management view: includes parked categories.
  listAll: async () => (await axiosClient.get<Envelope<CategoryView[]>>('/categories/all')).data.data,
  create: async (body: Record<string, unknown>) =>
    (await axiosClient.post<Envelope<CategoryView>>('/categories', body)).data.data,
  update: async (id: string, body: Record<string, unknown>) =>
    (await axiosClient.patch<Envelope<CategoryView>>(`/categories/${id}`, body)).data.data,
  setStatus: async (id: string, isActive: boolean) =>
    (await axiosClient.patch<Envelope<CategoryView>>(`/categories/${id}/status`, { isActive })).data.data,
  remove: async (id: string) => (await axiosClient.delete<Envelope<unknown>>(`/categories/${id}`)).data.data,
}
