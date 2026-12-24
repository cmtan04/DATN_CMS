import { OWNER_ENDPOINTS } from "./owner.endpoint";
import type {
  AdminOwner,
  AdminOwnerListQuery,
  AdminOwnersResponse,
  OwnerRevocationPreview,
  RevokeOwnerResult,
  UpdateAdminOwnerStatus,
} from "../types";
import { axiosClient } from "@shared/services";

export const ownerApi = {
  listOwners: async (
    params?: AdminOwnerListQuery,
  ): Promise<AdminOwnersResponse> => {
    const response = await axiosClient.get<AdminOwnersResponse>(
      OWNER_ENDPOINTS.LIST_OWNERS,
      {
        params,
      },
    );

    return response.data;
  },

  updateOwnerStatus: async (
    userId: string,
    status: UpdateAdminOwnerStatus,
    rejectReason?: string,
  ) => {
    const trimmedReason = rejectReason?.trim();
    const response = await axiosClient.patch<AdminOwner>(
      OWNER_ENDPOINTS.UPDATE_OWNER_STATUS(userId),
      trimmedReason ? { status, rejectReason: trimmedReason } : { status },
    );

    return response.data;
  },

  /** What removing the role would meet. Changes nothing. */
  previewRevocation: async (userId: string) => {
    const response = await axiosClient.get<OwnerRevocationPreview>(
      OWNER_ENDPOINTS.REVOCATION(userId),
    );

    return response.data;
  },

  /** Turns the owner back into a customer. */
  revokeOwner: async (userId: string, reason: string) => {
    const response = await axiosClient.post<RevokeOwnerResult>(
      OWNER_ENDPOINTS.REVOKE(userId),
      { reason },
    );

    return response.data;
  },
};
