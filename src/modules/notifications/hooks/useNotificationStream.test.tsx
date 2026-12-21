import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { PropsWithChildren } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { axiosClient } from "@shared/services";
import { useNotificationStream } from "./useNotificationStream";
import { useNotifications } from "./useNotifications";

const instances: TestSource[] = [];
const key = ["notifications", "me", 8];
const incoming = {
  id: 2, userId: 8, title: "Live", message: "Live", isRead: false, type: "GENERAL",
  createdAt: "2026-12-18T01:03:00Z", updatedAt: "2026-12-18T01:03:00Z",
};

class TestSource {
  static CLOSED = 2;
  readyState = 1;
  onopen: (() => void) | null = null;
  onmessage: ((event: MessageEvent<string>) => void) | null = null;
  onerror: (() => void) | null = null;
  readonly url: string;
  constructor(url: string) {
    this.url = url;
    instances.push(this);
  }
  close() { this.readyState = TestSource.CLOSED; }
  send(value: unknown) { this.onmessage?.(new MessageEvent("message", { data: JSON.stringify(value) })); }
}

function setup() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: PropsWithChildren) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const hook = renderHook(({ token }) => {
    useNotificationStream({ userId: 8, accessToken: token, enabled: Boolean(token) });
    return useNotifications(8);
  }, { wrapper, initialProps: { token: "token-one" } });
  return { client, hook };
}

beforeEach(() => {
  instances.length = 0;
  vi.stubGlobal("EventSource", TestSource);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("supersedes an initial snapshot when a committed event arrives", async () => {
  let initial: AbortSignal | undefined;
  const get = vi.spyOn(axiosClient, "get")
    .mockImplementationOnce((_url, config) => new Promise(() => {
      initial = config?.signal as AbortSignal;
    }))
    .mockResolvedValue({ data: { items: [incoming], unreadCount: 1 } });
  const { client } = setup();

  await waitFor(() => expect(initial).toBeDefined());
  await act(async () => { instances[0].send(incoming); });
  expect(initial?.aborted).toBe(true);
  await waitFor(() => expect(client.getQueryData(key)).toEqual({ items: [incoming], unreadCount: 1 }));
  expect(get).toHaveBeenCalledTimes(2);
});

it("reconciles on reconnect and terminal errors, rejects bad events and retires the old token", async () => {
  const readItem = { ...incoming, isRead: true };
  const get = vi.spyOn(axiosClient, "get")
    .mockResolvedValueOnce({ data: { items: [], unreadCount: 0 } })
    .mockResolvedValue({ data: { items: [readItem], unreadCount: 0 } });
  const { client, hook } = setup();
  const first = instances[0];
  expect(new URL(first.url).searchParams.get("audience")).toBe("cms");
  await waitFor(() => expect(hook.result.current.isSuccess).toBe(true));

  await act(async () => { first.onopen?.(); });
  await waitFor(() => expect(client.getQueryData(key)).toEqual({ items: [readItem], unreadCount: 0 }));
  await act(async () => {
    first.send(incoming);
    first.send({ ...incoming, id: 3, userId: 9 });
    first.send({ ...incoming, id: 3, createdAt: "invalid" });
    first.onerror?.();
  });
  expect(get).toHaveBeenCalledTimes(2);

  const staleHandler = first.onmessage;
  first.readyState = TestSource.CLOSED;
  await act(async () => { first.onerror?.(); first.onerror?.(); });
  await waitFor(() => expect(get).toHaveBeenCalledTimes(3));
  hook.rerender({ token: "token-two" });
  expect(first.readyState).toBe(TestSource.CLOSED);
  expect(new URL(instances[1].url).searchParams.get("token")).toBe("token-two");

  await act(async () => {
    staleHandler?.(new MessageEvent("message", { data: JSON.stringify({ ...incoming, id: 3 }) }));
  });
  expect(client.getQueryData(key)).toEqual({ items: [readItem], unreadCount: 0 });
  expect(get).toHaveBeenCalledTimes(3);
});
