import { axiosClient } from "@shared/services";
import type { BookingType, PaginatedMeta, SortOrder } from "@shared/types";
import { NotSentError, type NoShowState } from "@shared/utils";
import { PAYOS_TIMEOUT } from "../transfers/api";

export interface AdminBookingRow {
  id: number;
  bookingCode: string;
  bookingType: BookingType;
  createdAt: string;
  status: number;
  noShowState: NoShowState | null;
  noShowAt: string | null;
  /** False when the system closed the booking because nobody reported. */
  noShowReportedByOwner: boolean;
  /** What the guest told the admins; never shown to the owner. */
  arrivalNote: string | null;
  cancelReason: string | null;
  cancelledByAdmin: boolean;
  startDate: string;
  endDate: string;
  startTime: string | null;
  endTime: string | null;
  totalAmount: number;
  /** The deposit received; 0 when none was. */
  depositAmount: number;
  location: { id: number; name: string | null };
  guest: {
    id: number;
    fullName: string | null;
    email: string | null;
    phone: string | null;
  };
  owner: {
    id: number | null;
    fullName: string | null;
    reportedNoShowCount: number;
    finishedCount: number;
  };
}

export interface AdminBookingList {
  data: AdminBookingRow[];
  /** `disputedCount` covers the whole system, whatever the filters. */
  meta: PaginatedMeta & { disputedCount: number };
}

export interface AdminBookingListParams {
  page: number;
  limit: number;
  search?: string;
  status?: number;
  noShowState?: string;
  sortBy?: string;
  sortOrder?: SortOrder;
}

export interface CancelResult {
  bookingCode: string;
  bookingStatus: number;
  refundAmount: number;
  refundRequestId: number | null;
}

export const bookingsQueryKey = ["admin", "bookings"] as const;

/** Everything that closing a booking may change. */
export const bookingClosureKeys = [
  bookingsQueryKey,
  ["admin", "refunds"],
  ["admin", "payouts"],
  ["admin-locations"],
] as const;

export const bookingsApi = {
  async list(params: AdminBookingListParams) {
    const { data } = await axiosClient.get<AdminBookingList>("/admin/bookings", {
      params,
    });
    return data;
  },
  /** Cancelling closes the payment links on payOS first, which takes long. */
  async cancel(id: number, reason: string) {
    const { data } = await axiosClient.post<CancelResult>(
      `/admin/bookings/${id}/cancel`,
      { reason },
      PAYOS_TIMEOUT,
    );
    return data;
  },
  async decide(id: number, input: { guestStayed: boolean; note: string }) {
    await axiosClient.post(`/admin/bookings/${id}/no-show-decision`, input);
  },
};

/** What the admin is told about before confirming, and must still be true. */
const sameTerms = (a: AdminBookingRow, b: AdminBookingRow) =>
  a.status === b.status &&
  a.noShowState === b.noShowState &&
  a.noShowReportedByOwner === b.noShowReportedByOwner &&
  a.depositAmount === b.depositAmount;

/**
 * Sends an action only if the booking is still as the admin saw it. The API
 * would accept a cancellation after the guest has paid, although the dialog
 * said that there was nothing to refund. The booking is read by its code, as
 * it may have left the filtered list.
 */
export async function sendIfUnchanged<Result>(
  seen: AdminBookingRow,
  send: () => Promise<Result>,
): Promise<{ changed: AdminBookingRow } | { result: Result }> {
  const rows = await bookingsApi
    .list({ page: 1, limit: 100, search: seen.bookingCode })
    .then(({ data }) => data)
    .catch(() => []);
  const now = rows.find(({ id }) => id === seen.id);
  if (!now) {
    throw new NotSentError("Không đọc lại được đơn nên chưa gửi gì. Hãy thử lại.");
  }
  if (!sameTerms(seen, now)) return { changed: now };
  return { result: await send() };
}
