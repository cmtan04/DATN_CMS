import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import type { NotificationList } from "@shared/types";
import { notificationsApi } from "../api";
import { notificationsQueryKeys } from "./queryKeys";

export const useNotifications = (userId?: number) =>
  useQuery({
    queryKey: notificationsQueryKeys.me(userId),
    enabled: userId !== undefined,
    retry: false,
    queryFn: async ({ signal }) => {
      const data = await notificationsApi.listCurrentUserNotifications(signal);
      if (!Array.isArray(data?.items) || data.items.some((item) => item?.userId !== userId) ||
          !Number.isSafeInteger(data.unreadCount) || data.unreadCount < 0) {
        throw new Error("Invalid notification list");
      }
      return data;
    },
  });

export const useMarkNotificationRead = (userId?: number) => {
  const client = useQueryClient();
  const queryKey = notificationsQueryKeys.me(userId);
  const scope = { queryKey, exact: true } as const;

  return useMutation({
    mutationFn: async (id: number) => {
      const cache = client.getQueryCache();
      const activeQuery = cache.find(scope);
      if (userId === undefined || !activeQuery) return false;
      // Logout clears the cache, even when the same account signs in again.
      const isCurrent = () => cache.find(scope) === activeQuery;

      try {
        const updated = await notificationsApi.markRead(id);
        if (!isCurrent()) return false;
        if (updated.id !== id || updated.userId !== userId || !updated.isRead) {
          throw new Error("Invalid notification read confirmation");
        }

        await client.cancelQueries(scope);
        if (!isCurrent()) return false;
        client.setQueryData<NotificationList>(queryKey, (current) => {
          const existing = current?.items.find((item) => item.id === id);
          if (!current || !existing || existing.isRead) return current;
          return {
            items: current.items.map((item) => item.id === id ? updated : item),
            unreadCount: Math.max(0, current.unreadCount - 1),
          };
        });
        void client.invalidateQueries(scope);
        return true;
      } catch (error) {
        if (!isCurrent()) return false;
        if (isAxiosError(error) && [403, 404].includes(error.response?.status ?? 0)) {
          await client.cancelQueries(scope);
          if (!isCurrent()) return false;
          void client.invalidateQueries(scope);
        }
        throw error;
      }
    },
  });
};

export const useMarkAllNotificationsRead = (userId?: number) => {
  const client = useQueryClient();
  const queryKey = notificationsQueryKeys.me(userId);
  const scope = { queryKey, exact: true } as const;

  return useMutation({
    // Offline, the default waits for the network and never reports an error.
    networkMode: "always",
    /** False when the session changed meanwhile; there is nothing to show then. */
    mutationFn: async () => {
      const cache = client.getQueryCache();
      const activeQuery = cache.find(scope);
      if (userId === undefined || !activeQuery) return false;
      // Logout clears the cache, even when the same account signs in again.
      const isCurrent = () => cache.find(scope) === activeQuery;
      const listed = new Set(
        client.getQueryData<NotificationList>(queryKey)?.items.map(({ id }) => id),
      );

      try {
        const result = await notificationsApi.markAllRead();
        if (!isCurrent()) return false;
        if (!Number.isSafeInteger(result?.updated) || result.updated < 0) {
          throw new Error("Invalid mark all confirmation");
        }

        await client.cancelQueries(scope);
        if (!isCurrent()) return false;
        client.setQueryData<NotificationList>(queryKey, (current) => {
          if (!current) return current;
          // One that arrived meanwhile may be newer than the server's update.
          const items = current.items.map((item) =>
            listed.has(item.id) ? { ...item, isRead: true } : item,
          );
          return { items, unreadCount: items.filter(({ isRead }) => !isRead).length };
        });
        void client.invalidateQueries(scope);
        return true;
      } catch (error) {
        if (!isCurrent()) return false;
        throw error;
      }
    },
  });
};
