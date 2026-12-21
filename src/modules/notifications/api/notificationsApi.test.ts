import { afterEach, expect, it, vi } from "vitest";
import { axiosClient } from "@shared/services";
import { notificationsApi } from "./notificationsApi";

afterEach(() => vi.restoreAllMocks());

it("requests the backend unread count and passes query cancellation to Axios", async () => {
  const { signal } = new AbortController();
  const snapshot = { items: [], unreadCount: 0 };
  const get = vi.spyOn(axiosClient, "get").mockResolvedValue({ data: snapshot });

  await expect(notificationsApi.listCurrentUserNotifications(signal)).resolves.toEqual(snapshot);
  expect(get).toHaveBeenCalledWith("/notifications/me", {
    params: { includeUnreadCount: true },
    signal,
  });
});
