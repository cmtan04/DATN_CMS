import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import { AxiosError } from "axios";
import type { PropsWithChildren } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { axiosClient } from "@shared/services";
import { useMarkNotificationRead } from "./useNotifications";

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
  return { client, mutation: hook.result };
}

afterEach(() => vi.restoreAllMocks());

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
