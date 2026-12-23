import { onlineManager, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, screen, waitFor } from "@testing-library/react";
import { App } from "antd";
import type { ReactNode } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { useConfirmedAction } from "./useConfirmedAction";

afterEach(() => onlineManager.setOnline(true));

const setup = (mutationFn: () => Promise<string>) => {
  const client = new QueryClient();
  const invalidate = vi.spyOn(client, "invalidateQueries");
  const onDone = vi.fn();
  const { result } = renderHook(
    () =>
      useConfirmedAction<string>({ mutationFn, fallback: "Lỗi", refresh: [["a"], ["b"]], onDone }),
    {
      wrapper: ({ children }: { children: ReactNode }) => (
        <QueryClientProvider client={client}>
          <App>{children}</App>
        </QueryClientProvider>
      ),
    },
  );
  return { result, invalidate, onDone };
};

it("reads everything again after a success", async () => {
  const { result, invalidate, onDone } = setup(() => Promise.resolve("ok"));
  act(() => result.current.mutate());
  await waitFor(() => expect(onDone).toHaveBeenCalled());
  await waitFor(() => expect(invalidate).toHaveBeenCalledTimes(2));
});

it("fails at once when offline, and is not sent on reconnecting", async () => {
  onlineManager.setOnline(false);
  const send = vi.fn().mockRejectedValue(new Error("Network Error"));
  const { result, invalidate, onDone } = setup(send);
  act(() => result.current.mutate());

  expect(await screen.findByText(/^Chưa rõ kết quả/)).toBeInTheDocument();
  expect(invalidate).toHaveBeenCalledTimes(2);
  act(() => onlineManager.setOnline(true));
  await Promise.resolve();
  expect(send).toHaveBeenCalledTimes(1);
  expect(onDone).not.toHaveBeenCalled();
});
