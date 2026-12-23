import type { NotificationItem, NotificationList } from "@shared/types";
import { axiosClient } from "@shared/services";

export const notificationsApi = {
  async listCurrentUserNotifications(signal?: AbortSignal): Promise<NotificationList> {
    const { data } = await axiosClient.get<NotificationList>("/notifications/me", {
      params: { includeUnreadCount: true },
      signal,
    });
    return data;
  },

  async markRead(notificationId: number): Promise<NotificationItem> {
    const { data } = await axiosClient.patch<NotificationItem>(
      `/notifications/${notificationId}/read`,
    );
    return data;
  },

  async markAllRead(): Promise<{ updated: number }> {
    const { data } = await axiosClient.patch<{ updated: number }>("/notifications/read-all");
    return data;
  },
};
