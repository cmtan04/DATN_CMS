import { OWNER_ENDPOINTS } from "./owner.endpoint";
import type {
  AdminOwner,
  AdminOwnerListQuery,
  AdminOwnersResponse,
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
};
