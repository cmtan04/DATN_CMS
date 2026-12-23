import { axiosClient } from "@shared/services";
import type { PaginatedResponse, SortOrder } from "@shared/types";

export type RefundStatus =
  | "PENDING"
  | "PROCESSING"
  | "MANUAL"
  | "FAILED"
  | "NEEDS_BANK_INFO"
  | "COMPLETED"
  | "REJECTED"
  | "CANCELLED";

export interface RefundRow {
  id: number;
  bookingCode: string | null;
  locationName: string | null;
  userId: number;
  userFullName: string | null;
  userEmail: string | null;
  totalAmount: number;
  refundAmount: number;
  cancellationFee: number;
  refundPercentage: number;
  bankName: string;
  accountNumber: string;
  accountHolder: string;
  reason: string | null;
  status: RefundStatus;
  adminNote: string | null;
  /** The admin holding the refund; means nothing unless status is MANUAL. */
  manualBy: number | null;
  transferReference: string | null;
  transferError: string | null;
  cancelledAt: string | null;
  checkInAt: string | null;
  processedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

/** What claiming returns: the refund itself, without its booking and guest. */
export type ClaimedRefund = Pick<
  RefundRow,
  | "id"
  | "totalAmount"
  | "refundAmount"
  | "cancellationFee"
  | "refundPercentage"
  | "bankName"
  | "accountNumber"
  | "accountHolder"
  | "status"
  | "adminNote"
  | "manualBy"
  | "updatedAt"
>;

export interface RefundListParams {
  page: number;
  limit: number;
  search?: string;
  status?: string;
  sortBy: string;
  sortOrder: SortOrder;
}

export const refundsQueryKey = ["admin", "refunds"] as const;

const url = (id: number, action = "") => `/admin/refunds/${id}${action}`;

export const refundsApi = {
  async list(params: RefundListParams) {
    const { data } = await axiosClient.get<PaginatedResponse<RefundRow>>(
      "/admin/refunds",
      { params },
    );
    return data;
  },
  async claim(id: number) {
    const { data } = await axiosClient.post<ClaimedRefund>(
      url(id, "/manual-claim"),
    );
    return data;
  },
  release: (id: number) =>
    axiosClient.post(url(id, "/manual-release"), { notTransferred: true }),
  complete: (id: number, transferReference: string, adminNote?: string) =>
    axiosClient.patch(url(id), {
      status: "COMPLETED",
      transferReference,
      ...(adminNote ? { adminNote } : {}),
    }),
  reject: (id: number, adminNote: string) =>
    axiosClient.patch(url(id), { status: "REJECTED", adminNote }),
  requestBankUpdate: (id: number, reason: string) =>
    axiosClient.post(url(id, "/request-bank-update"), { reason }),
  cancelBankUpdate: (id: number) =>
    axiosClient.post(url(id, "/cancel-bank-update")),
};
