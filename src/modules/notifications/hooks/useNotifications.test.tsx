import { onlineManager, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import { AxiosError } from "axios";
import type { PropsWithChildren } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { axiosClient } from "@shared/services";
import { useMarkAllNotificationsRead, useMarkNotificationRead } from "./useNotifications";

const queryKey = ["notifications", "me", 8];
const item = {
  id: 1, userId: 8, title: "Test", message: "Test", type: "GENERAL", isRead: false,
  createdAt: "2026-12-18T01:00:00Z", updatedAt: "2026-12-18T01:00:00Z",
};
const unread = { items: [item], unreadCount: 1 };

function setup() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  client.setQueryData(queryKey, unread);
  const wrapper = ({ children }: PropsWithChildren) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const hook = renderHook(() => useMarkNotificationRead(8), { wrapper });
  const all = renderHook(() => useMarkAllNotificationsRead(8), { wrapper });
  return { client, mutation: hook.result, markAll: all.result };
}

afterEach(() => {
  vi.restoreAllMocks();
  onlineManager.setOnline(true);
});

it("applies a confirmed read once even when PATCH succeeds again", async () => {
  const { client, mutation } = setup();
  const updated = { ...item, isRead: true };
  vi.spyOn(axiosClient, "patch").mockResolvedValue({ data: updated });

  await act(async () => { await mutation.current.mutateAsync(item.id); });
  await act(async () => { await mutation.current.mutateAsync(item.id); });
  expect(client.getQueryData(queryKey)).toEqual({ items: [updated], unreadCount: 0 });
});

it.each([403, 404])("preserves the read state and invalidates the list on HTTP %s", async (status) => {
  const { client, mutation } = setup();
  const error = new AxiosError();
  Object.assign(error, { response: { status } });
  vi.spyOn(axiosClient, "patch").mockRejectedValue(error);

  await act(async () => {
    await expect(mutation.current.mutateAsync(item.id)).rejects.toBe(error);
  });
  expect(client.getQueryData(queryKey)).toEqual(unread);
  expect(client.getQueryState(queryKey)?.isInvalidated).toBe(true);
});

it("discards a prior session's PATCH after the same account signs in again", async () => {
  const { client, mutation } = setup();
  let finishPatch!: (value: { data: typeof item }) => void;
  vi.spyOn(axiosClient, "patch").mockImplementation(() => new Promise((resolve) => {
    finishPatch = resolve;
  }));

  await act(async () => {
    const pending = mutation.current.mutateAsync(item.id);
    await Promise.resolve();
    await Promise.resolve();
    client.clear();
    client.setQueryData(queryKey, unread);
    finishPatch({ data: { ...item, isRead: true } });
    await expect(pending).resolves.toBe(false);
  });
  expect(client.getQueryData(queryKey)).toEqual(unread);
});

function holdPatch() {
  let resolve!: (value: { data: unknown }) => void;
  let reject!: (error: Error) => void;
  const patch = vi.spyOn(axiosClient, "patch").mockImplementation(() => new Promise((yes, no) => {
    resolve = yes;
    reject = no;
  }));
  return { patch, resolve: () => resolve({ data: { updated: 130 } }), reject: () => reject(new AxiosError()) };
}

it("marks all in one request, only after it is confirmed, and leaves later arrivals unread", async () => {
  const { client, markAll } = setup();
  client.setQueryData(queryKey, { items: [item], unreadCount: 130 });
  const { patch, resolve } = holdPatch();
  const late = { ...item, id: 2 };

  await act(async () => {
    const pending = markAll.current.mutateAsync();
    await Promise.resolve();
    expect(client.getQueryData(queryKey)).toEqual({ items: [item], unreadCount: 130 });
    client.setQueryData(queryKey, { items: [late, item], unreadCount: 131 });
    resolve();
    await expect(pending).resolves.toBe(true);
  });
  expect(patch.mock.calls).toEqual([["/notifications/read-all"]]);
  expect(client.getQueryData(queryKey)).toEqual({
    items: [late, { ...item, isRead: true }],
    unreadCount: 1,
  });
  expect(client.getQueryState(queryKey)?.isInvalidated).toBe(true);
});

it.each([undefined, {}, { updated: -1 }, { updated: "3" }])(
  "keeps everything unread when marking all answers %j",
  async (data) => {
    const { client, markAll } = setup();
    vi.spyOn(axiosClient, "patch").mockResolvedValue({ data });
    await act(async () => {
      await expect(markAll.current.mutateAsync()).rejects.toThrow();
    });
    expect(client.getQueryData(queryKey)).toEqual(unread);
  },
);

it("fails at once when marking all offline, instead of waiting for the network", async () => {
  const { client, markAll } = setup();
  const error = new AxiosError("Network Error");
  vi.spyOn(axiosClient, "patch").mockRejectedValue(error);
  onlineManager.setOnline(false);
  await act(async () => {
    await expect(markAll.current.mutateAsync()).rejects.toBe(error);
  });
  expect(client.getQueryData(queryKey)).toEqual(unread);
});

it.each(["resolve", "reject"] as const)(
  "ignores a prior session's mark all that ends in %s, for the same account too",
  async (end) => {
    const { client, markAll } = setup();
    const held = holdPatch();
    await act(async () => {
      const pending = markAll.current.mutateAsync();
      await Promise.resolve();
      client.clear();
      client.setQueryData(queryKey, unread);
      held[end]();
      await expect(pending).resolves.toBe(false);
    });
    expect(client.getQueryData(queryKey)).toEqual(unread);
  },
);
