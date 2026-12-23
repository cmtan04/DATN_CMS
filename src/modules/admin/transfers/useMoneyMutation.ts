import { useIsMutating, useMutation } from "@tanstack/react-query";
import { App } from "antd";
import { extractMoneyError } from "@shared/utils";
import { useRefreshMoney } from "./api";

const mutationKey = ["money"];

/** Whether any write about money is running, inside a modal's history too. */
export const useMoneyBusy = () => useIsMutating({ mutationKey }) > 0;

interface MoneyMutation<Result, Input> {
  mutationFn: (input: Input) => Promise<Result>;
  fallback: string;
  onDone: (result: Result) => void;
  onFailed: (error: unknown, input: Input) => void;
}

/** A write about money: sent once, and followed by a fresh read of everything. */
export function useMoneyMutation<Result, Input = void>({
  mutationFn,
  fallback,
  onDone,
  onFailed,
}: MoneyMutation<Result, Input>) {
  const { message } = App.useApp();
  const refresh = useRefreshMoney();

  return useMutation({
    mutationKey,
    mutationFn,
    // By default a request made offline waits and is sent on reconnecting,
    // long after the admin may have paid in another way.
    networkMode: "always",
    onSuccess: (result) => onDone(result),
    onError: (error: unknown, input) => {
      message.error(extractMoneyError(error, fallback));
      onFailed(error, input);
    },
    onSettled: refresh,
  });
}
