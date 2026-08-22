import { axiosClient } from '@shared/services'
import type {
  AdminHost,
  AdminHostStatusQuery,
  UpdateAdminHostStatus,
} from '../types'

export const hostsApi = {
  async listHosts(status?: AdminHostStatusQuery): Promise<AdminHost[]> {
    const { data } = await axiosClient.get<AdminHost[]>('/admin/hosts', {
      params: status ? { status } : undefined,
    })
    return data
  },

  async updateHostStatus(
    userId: string,
    status: UpdateAdminHostStatus,
  ): Promise<AdminHost> {
    const { data } = await axiosClient.patch<AdminHost>(
      `/admin/hosts/${userId}/status`,
      { status },
    )
    return data
  },
}
