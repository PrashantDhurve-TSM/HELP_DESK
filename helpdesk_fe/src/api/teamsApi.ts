import { axiosClient } from './axiosClient'
import type { TeamView, UserView } from './types'

interface Envelope<T> { success: true; data: T }

export const teamsApi = {
  list: async () => (await axiosClient.get<Envelope<TeamView[]>>('/teams')).data.data,
  // Admin management view: includes parked teams.
  listAll: async () => (await axiosClient.get<Envelope<TeamView[]>>('/teams/all')).data.data,
  create: async (body: Record<string, unknown>) =>
    (await axiosClient.post<Envelope<TeamView>>('/teams', body)).data.data,
  update: async (id: string, body: Record<string, unknown>) =>
    (await axiosClient.patch<Envelope<TeamView>>(`/teams/${id}`, body)).data.data,
  setStatus: async (id: string, isActive: boolean) =>
    (await axiosClient.patch<Envelope<TeamView>>(`/teams/${id}/status`, { isActive })).data.data,
  remove: async (id: string) => (await axiosClient.delete<Envelope<unknown>>(`/teams/${id}`)).data,
  addMember: async (id: string, userId: string) =>
    (await axiosClient.post<Envelope<TeamView>>(`/teams/${id}/members`, { userId })).data.data,
  removeMember: async (id: string, userId: string) =>
    (await axiosClient.patch<Envelope<TeamView>>(`/teams/${id}/members/${userId}`)).data.data,
  members: async (id: string) =>
    (await axiosClient.get<Envelope<UserView[]>>(`/teams/${id}/members`)).data.data,
}
