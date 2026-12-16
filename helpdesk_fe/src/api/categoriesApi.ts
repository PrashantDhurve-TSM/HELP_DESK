import { axiosClient } from './axiosClient'
import type { CategoryView } from './types'

interface Envelope<T> { success: true; data: T }

export const categoriesApi = {
  list: async () => (await axiosClient.get<Envelope<CategoryView[]>>('/categories')).data.data,
  update: async (id: string, body: Record<string, unknown>) =>
    (await axiosClient.patch<Envelope<CategoryView>>(`/categories/${id}`, body)).data.data,
}
