import { axiosClient } from "@shared/services";
import type { PaginatedResponse, UnlockRequest } from "@shared/types";

/** The API refuses more rows per page. */
export const UNLOCK_REQUESTS_MAX_LIMIT = 50;

export interface AdminUnlockRequest extends UnlockRequest {
  location: {
    id: number;
    name: string;
    isLocked: boolean;
    /** Of the present lock; null once the location is unlocked. */
    lockReason: string | null;
    lockedAt: string | null;
  };
  owner: {
    id: number;
    fullName: string | null;
    email: string | null;
    phoneNumber: string | null;
  };
}

export interface AccountUnlockRequest extends UnlockRequest {
  user: {
    id: number;
    fullName: string | null;
    email: string;
    phoneNumber: string | null;
    userRole: number;
    status: number;
    /** Of the present lock; null once the account is unlocked. */
    lockReason: string | null;
    lockedAt: string | null;
  };
}

interface UnlockRequests<Row> extends PaginatedResponse<Row> {
  /** Whatever the filter. */
  pendingCount: number;
}

export const unlockRequestsKey = ["admin", "unlock-requests"] as const;

const apiAt = <Row>(path: string) => ({
  async list(params: { page: number; limit: number; status?: string; search?: string }) {
    const { data } = await axiosClient.get<UnlockRequests<Row>>(path, { params });
    return data;
  },
  async reject(id: number, reason: string) {
    const { data } = await axiosClient.patch<UnlockRequest>(`${path}/${id}/reject`, { reason });
    return data;
  },
});
export type UnlockRequestApi<Row> = ReturnType<typeof apiAt<Row>>;

export const locationRequestsApi = apiAt<AdminUnlockRequest>("/admin/location-unlock-requests");
export const accountRequestsApi = apiAt<AccountUnlockRequest>("/admin/account-unlock-requests");
