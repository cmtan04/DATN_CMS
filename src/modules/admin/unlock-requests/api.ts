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

export interface AdminUnlockRequests extends PaginatedResponse<AdminUnlockRequest> {
  /** Whatever the filter. */
  pendingCount: number;
}

export const unlockRequestsKey = ["admin", "unlock-requests"] as const;

export const unlockRequestsApi = {
  async list(params: { page: number; limit: number; status?: string; search?: string }) {
    const { data } = await axiosClient.get<AdminUnlockRequests>(
      "/admin/location-unlock-requests",
      { params },
    );
    return data;
  },
  async reject(id: number, reason: string) {
    const { data } = await axiosClient.patch<UnlockRequest>(
      `/admin/location-unlock-requests/${id}/reject`,
      { reason },
    );
    return data;
  },
};
