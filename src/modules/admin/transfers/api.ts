import {
  useQuery,
  useQueryClient,
  type UseQueryResult,
} from "@tanstack/react-query";
import { useCallback } from "react";
import { axiosClient } from "@shared/services";

/** Refunds and owner payouts are approved and sent the same way. */
export type TransferSource = "refunds" | "payouts";

export interface Transfer {
  id: number;
  attempt: number;
  referenceId: string;
  status: "QUEUED" | "SENDING" | "SENT" | "SUCCEEDED" | "FAILED";
  amount: number;
  bankName: string;
  accountNumberMasked: string;
  accountHolder: string;
  gatewayId: string | null;
  bankReference: string | null;
  recipientName: string | null;
  needsResolution: boolean;
  errorMessage: string | null;
  approvedBy: number | null;
  resolvedBy: number | null;
  resolveNote: string | null;
  createdAt: string;
  completedAt: string | null;
}

export type SkipReason =
  | "BANK_UNKNOWN"
  | "BANK_UNSUPPORTED"
  | "ACCOUNT_INVALID"
  | "NO_BANK_ACCOUNT"
  | "NO_SHOW_REVIEW";

export interface ApprovalPreview {
  ids: number[];
  fingerprint: string;
  count: number;
  totalAmount: number;
  balance: number | null;
  configured: boolean;
  /** Payable rows left for another batch. */
  remaining: number;
  items: Array<{
    id: number;
    amount: number;
    bankName: string;
    accountNumberMasked: string;
    accountHolder: string;
  }>;
  skipped: Array<{ id: number; reason: SkipReason }>;
}

export interface ChannelBalance {
  configured: boolean;
  balance: number | null;
  accountNumberMasked: string | null;
}

export type Resolution =
  | { outcome: "SENT"; transferReference: string; note: string }
  | { outcome: "NOT_SENT"; note: string };

/**
 * The API asks payOS, up to 10 seconds a call, before it answers these. The
 * default limit would give up while money is being sent.
 */
export const PAYOS_TIMEOUT = { timeout: 60_000 };

/** While an automatic transfer is on its way, its result is read this often. */
export const TRANSFER_POLL_MS = 10_000;

/** Everything about a source sits under this key, so one refresh covers it. */
export const sourceKey = (source: TransferSource) => ["admin", source] as const;
export const previewKey = (source: TransferSource) =>
  [...sourceKey(source), "preview"] as const;
const balanceKey = ["admin", "transfer-balance"] as const;

export const transfersApi = {
  async balance() {
    const { data } = await axiosClient.get<ChannelBalance>(
      "/admin/transfers/balance",
      PAYOS_TIMEOUT,
    );
    return data;
  },
  async history(source: TransferSource, id: number) {
    const { data } = await axiosClient.get<Transfer[]>(
      `/admin/${source}/${id}/transfers`,
    );
    return data;
  },
  async preview(source: TransferSource) {
    const { data } = await axiosClient.get<ApprovalPreview>(
      `/admin/${source}/approval-preview`,
      PAYOS_TIMEOUT,
    );
    return data;
  },
  async approveAll(
    source: TransferSource,
    { ids, fingerprint }: Pick<ApprovalPreview, "ids" | "fingerprint">,
  ) {
    const { data } = await axiosClient.post<{
      approved: number;
      totalAmount: number;
    }>(`/admin/${source}/approve-all`, { ids, fingerprint }, PAYOS_TIMEOUT);
    return data;
  },
  approve: (
    source: TransferSource,
    id: number,
    input: { fingerprint: string; bankBin?: string },
  ) => axiosClient.post(`/admin/${source}/${id}/approve`, input, PAYOS_TIMEOUT),
  resolve: (id: number, resolution: Resolution) =>
    axiosClient.post(`/admin/transfers/${id}/resolve`, resolution, PAYOS_TIMEOUT),
  cancel: (id: number) => axiosClient.post(`/admin/transfers/${id}/cancel`),
};

export const useChannelBalance = () =>
  useQuery({
    queryKey: balanceKey,
    queryFn: transfersApi.balance,
    staleTime: 60_000,
  });

/**
 * The attempts of one refund or payout. They are read again whenever its
 * `status` changes, and never kept: an old copy may miss a failed attempt.
 */
export const useTransfers = (
  source: TransferSource,
  id: number,
  status: string,
  polling: boolean,
) =>
  useQuery({
    queryKey: [...sourceKey(source), "transfers", id, status],
    gcTime: 0,
    queryFn: () => transfersApi.history(source, id),
    refetchInterval: polling ? TRANSFER_POLL_MS : false,
  });

/**
 * Claims a manual transfer, unless an automatic attempt failed that the admin
 * has not looked up on payOS: it may still have paid. The attempts are read
 * right before, as another admin may have started one since.
 */
export async function claimChecked<Claimed>(
  source: TransferSource,
  id: number,
  checkedCodes: string[],
  claim: () => Promise<Claimed>,
): Promise<{ toCheck: string[] } | { claimed: Claimed }> {
  const failed = (await transfersApi.history(source, id))
    .filter(({ status }) => status === "FAILED")
    .map(({ referenceId }) => referenceId);
  if (failed.some((code) => !checkedCodes.includes(code))) {
    return { toCheck: failed };
  }
  return { claimed: await claim() };
}

/** Reads everything about money again, after any action on it. */
export const useRefreshMoney = () => {
  const queryClient = useQueryClient();
  return useCallback(() => {
    for (const queryKey of [
      sourceKey("refunds"),
      sourceKey("payouts"),
      balanceKey,
    ]) {
      void queryClient.invalidateQueries({ queryKey });
    }
  }, [queryClient]);
};

/** Why nothing can be sent automatically now, or null when it can. */
export const channelProblem = ({
  data,
  isError,
}: Pick<UseQueryResult<ChannelBalance>, "data" | "isError">) => {
  if (isError) return "Không đọc được kênh chi tự động.";
  if (!data) return "Đang kiểm tra kênh chi tự động.";
  if (!data.configured) return "Kênh chi tự động chưa được cấu hình.";
  if (data.balance === null) return "Không đọc được số dư kênh chi.";
  return null;
};
