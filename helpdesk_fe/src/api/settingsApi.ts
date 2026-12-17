import { axiosClient } from './axiosClient'
import type { SettingsView } from './types'

interface Envelope<T> { success: true; data: T }

export const settingsApi = {
  get: async () => (await axiosClient.get<Envelope<SettingsView>>('/settings')).data.data,
  updateSla: async (body: Pick<SettingsView, 'slaRules' | 'dueSoonPercent'> & { autoCloseWarnDays?: number }) =>
    (await axiosClient.patch<Envelope<SettingsView>>('/settings/sla', body)).data.data,
  updateOffices: async (offices: SettingsView['offices']) =>
    (await axiosClient.patch<Envelope<SettingsView>>('/settings/offices', offices)).data.data,
  removeOffice: async (name: string) =>
    (await axiosClient.delete<Envelope<SettingsView>>(`/settings/offices/${encodeURIComponent(name)}`)).data.data,
}
