import { axiosClient } from "@shared/services";
import type { PaginatedResponse } from "@shared/types";
import { PAYOS_TIMEOUT, sourceKey } from "../transfers/api";

export type PayoutStatus = "PENDING" | "PROCESSING" | "FAILED" | "PAID";

export interface AdminPayoutRow {
  id: number;
  bookingCode: string | null;
  ownerId: number;
  ownerName: string | null;
  ownerEmail: string | null;
  source: "CANCELLATION" | "NO_SHOW";
  /** Only for a no-show: whether the guest answered the owner's report. */
  guestReplied?: boolean;
  ownerReportedNoShowCount: number;
  ownerFinishedCount: number;
  amount: number;
  status: PayoutStatus;
  hasBankAccount: boolean;
  bankAccountChangedAt: string | null;
  bankName: string | null;
  accountNumberMasked: string | null;
  accountHolder: string | null;
  automatic: boolean;
  /** Null while the owner has no bank account. */
  fingerprint: string | null;
  transferError: string | null;
  claimVersion: number;
  claimedBy: number | null;
  claimedAt: string | null;
  bankAccountChangedSinceClaim: boolean;
  transferReference: string | null;
  paidAt: string | null;
  createdAt: string;
}

export interface AdminPayoutDetail extends AdminPayoutRow {
  /** The full account; null for an admin who may not act on this transfer. */
  bank: {
    bankBin: string;
    bankName: string;
    accountNumber: string;
    accountHolder: string;
  } | null;
  history: Array<{
    action: "CLAIM" | "RELEASE" | "CONFIRM";
    claimVersion: number;
    adminId: number;
    adminName: string | null;
    at: string;
    bankName: string | null;
    accountNumberMasked: string | null;
    accountHolder: string | null;
    reason: string | null;
  }>;
}

export const payoutsQueryKey = sourceKey("payouts");
export const payoutKey = (id: number) => [...payoutsQueryKey, "detail", id] as const;

const url = (id: number, action = "") => `/admin/payouts/${id}${action}`;

export const payoutsApi = {
  async list(params: { page: number; limit: number; status?: string }) {
    const { data } = await axiosClient.get<PaginatedResponse<AdminPayoutRow>>(
      "/admin/payouts",
      { params },
    );
    return data;
  },
  async detail(id: number) {
    return (await axiosClient.get<AdminPayoutDetail>(url(id))).data;
  },
  async claim(id: number) {
    return (
      await axiosClient.post<AdminPayoutDetail>(
        url(id, "/claim"),
        undefined,
        PAYOS_TIMEOUT,
      )
    ).data;
  },
  confirm: (id: number, input: { claimVersion: number; transferReference: string }) =>
    axiosClient.post(url(id, "/confirm"), input),
  release: (id: number, input: { claimVersion: number; reason: string }) =>
    axiosClient.post(url(id, "/release"), { ...input, notTransferred: true }),
};
