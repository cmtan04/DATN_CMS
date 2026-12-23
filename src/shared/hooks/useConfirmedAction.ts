import { useMutation, useQueryClient, type QueryKey } from "@tanstack/react-query";
import { App } from "antd";
import { extractActionError } from "@shared/utils";

interface ConfirmedAction<Result, Input> {
  mutationFn: (input: Input) => Promise<Result>;
  fallback: string;
  /** Read again whatever the outcome: a failed answer may hide a success. */
  refresh: readonly QueryKey[];
  onDone: (result: Result, input: Input) => void;
}

/** An action that cannot be undone: sent once, followed by a fresh read. */
export function useConfirmedAction<Result, Input = void>({
  mutationFn,
  fallback,
  refresh,
  onDone,
}: ConfirmedAction<Result, Input>) {
  const { message } = App.useApp();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn,
    // By default a request made offline waits and is sent on reconnecting.
    networkMode: "always",
    onSuccess: onDone,
    onError: (error: unknown) => {
      message.error(extractActionError(error, fallback));
    },
    onSettled: () => {
      for (const queryKey of refresh) {
        void queryClient.invalidateQueries({ queryKey });
      }
    },
  });
}
