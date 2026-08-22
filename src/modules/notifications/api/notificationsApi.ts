import { axiosClient } from '@shared/services'
import type { NotificationItem } from '@shared/types'

export const notificationsApi = {
  async listCurrentUserNotifications(): Promise<NotificationItem[]> {
    const { data } = await axiosClient.get<NotificationItem[]>('/notifications/me')
    return data
  },

  async markRead(notificationId: number): Promise<NotificationItem> {
    const { data } = await axiosClient.patch<NotificationItem>(
      `/notifications/${notificationId}/read`,
    )
    return data
  },
}
