import { axiosClient } from './axiosClient'
import type { TeamView, UserView } from './types'

interface Envelope<T> { success: true; data: T }

export const teamsApi = {
  list: async () => (await axiosClient.get<Envelope<TeamView[]>>('/teams')).data.data,
  create: async (body: Record<string, unknown>) =>
    (await axiosClient.post<Envelope<TeamView>>('/teams', body)).data.data,
  addMember: async (id: string, userId: string) =>
    (await axiosClient.post<Envelope<TeamView>>(`/teams/${id}/members`, { userId })).data.data,
  members: async (id: string) =>
    (await axiosClient.get<Envelope<UserView[]>>(`/teams/${id}/members`)).data.data,
}
