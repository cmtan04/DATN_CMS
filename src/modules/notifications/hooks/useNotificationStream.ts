import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { NotificationItem, NotificationList } from "@shared/types";
import {
  MOCK_SSE_EVENT,
  isMockModeEnabled,
  type CmsMockSsePayload,
} from "@shared/services/mock/mockConfig";
import { notificationsQueryKeys } from "./queryKeys";

interface UseNotificationStreamParams {
  accessToken?: string | null;
  enabled: boolean;
  userId?: number;
}

export const useNotificationStream = ({
  accessToken,
  enabled,
  userId,
}: UseNotificationStreamParams) => {
  const client = useQueryClient();

  useEffect(() => {
    if (!enabled || !userId || !accessToken) return;

    const queryKey = notificationsQueryKeys.me(userId);
    const scope = { queryKey, exact: true } as const;

    if (isMockModeEnabled()) {
      const handleMockEvent = (evt: Event) => {
        const payload = (evt as CustomEvent<CmsMockSsePayload>).detail;
        if (payload?.channel !== "notification") return;
        const item = parseNotification(JSON.stringify(payload.data));
        if (!item || item.userId !== userId) return;
        client.setQueryData<NotificationList>(queryKey, (current) => {
          if (!current || current.items.some(({ id }) => id === item.id)) return current;
          return {
            items: [item, ...current.items].sort((a, b) =>
              Date.parse(b.createdAt) - Date.parse(a.createdAt) || b.id - a.id),
            unreadCount: current.unreadCount + (item.isRead ? 0 : 1),
          };
        });
      };
      window.addEventListener(MOCK_SSE_EVENT, handleMockEvent);
      return () => {
        window.removeEventListener(MOCK_SSE_EVENT, handleMockEvent);
      };
    }

    const source = new EventSource(buildNotificationStreamUrl(userId, accessToken));
    let active = true;
    let terminalProbeStarted = false;

    const reconcile = async () => {
      if (!active) return;
      await client.cancelQueries(scope);
      if (active) await client.invalidateQueries(scope);
    };

    source.onopen = () => { void reconcile(); };
    source.onerror = () => {
      // CONNECTING retries natively. A terminal failure needs Axios to handle a possible 401.
      if (source.readyState === EventSource.CLOSED && !terminalProbeStarted) {
        terminalProbeStarted = true;
        void reconcile();
      }
    };
    source.onmessage = async ({ data }: MessageEvent<string>) => {
      if (!active) return;
      const item = parseNotification(data);
      if (!item || item.userId !== userId) return;

      const cached = client.getQueryData<NotificationList>(queryKey);
      if (cached?.items.some(({ id }) => id === item.id)) return;
      // Also cancel the first GET, which may contain an older snapshot and no cached data.
      await client.cancelQueries(scope);
      if (!active) return;

      client.setQueryData<NotificationList>(queryKey, (current) => {
        if (!current || current.items.some(({ id }) => id === item.id)) return current;
        return {
          items: [item, ...current.items].sort((a, b) =>
            Date.parse(b.createdAt) - Date.parse(a.createdAt) || b.id - a.id),
          unreadCount: current.unreadCount + (item.isRead ? 0 : 1),
        };
      });
      void client.invalidateQueries(scope);
    };

    return () => {
      active = false;
      source.close();
    };
  }, [accessToken, enabled, client, userId]);
};

const buildNotificationStreamUrl = (userId: number, token: string) => {
  const baseURL = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/+$/, "");
  const url = new URL(`${baseURL}/notifications/stream/${userId}`, window.location.origin);
  url.searchParams.set("token", token);
  url.searchParams.set("audience", "cms");
  return url.toString();
};

const parseNotification = (rawData: string): NotificationItem | null => {
  try {
    const value: unknown = JSON.parse(rawData);
    if (!value || typeof value !== "object") return null;
    const item = value as Partial<NotificationItem>;
    if (typeof item.id !== "number" || !Number.isSafeInteger(item.id) || item.id < 1 ||
        typeof item.userId !== "number" || typeof item.title !== "string" ||
        typeof item.message !== "string" || typeof item.type !== "string" ||
        typeof item.isRead !== "boolean" || typeof item.createdAt !== "string" ||
        !Number.isFinite(Date.parse(item.createdAt)) || typeof item.updatedAt !== "string" ||
        !Number.isFinite(Date.parse(item.updatedAt))) return null;
    return item as NotificationItem;
  } catch {
    return null;
  }
};
