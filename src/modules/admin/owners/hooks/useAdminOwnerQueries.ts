import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { App } from "antd";
import type {
  LocationRecord,
  PaginatedResponse,
  RecordStatus,
} from "@shared/types";
import type {
  AdminOwner,
  AdminOwnerListQuery,
  UpdateAdminOwnerStatus,
} from "../types";
import { ownerApi } from "../api";
import { adminOwnerQueryKeys } from "./queryKeys";

export const mapOwnerRequestStatusToRecordStatus = (
  status: number,
): RecordStatus => {
  if (status === 1) {
    return "pending";
  }
  if (status === 2) {
    return "active";
  }
  return "rejected";
};

export const mapRecordStatusToOwnerQuery = (
  status?: RecordStatus,
): "pending" | "approved" | "rejected" | undefined => {
  if (status === "pending") return "pending";
  if (status === "active" || status === "confirmed") return "approved";
  if (status === "rejected") return "rejected";
  return undefined;
};

export const mapRecordStatusToUpdateOwnerStatus = (
  status: RecordStatus,
): UpdateAdminOwnerStatus => {
  if (status === "active" || status === "confirmed") {
    return "approved";
  }
  if (status === "rejected") {
    return "rejected";
  }
  throw new Error("Trạng thái chủ phòng không hợp lệ.");
};

export const mapOwnerToRecord = (owner: AdminOwner): LocationRecord => {
  const fullName = owner.profile?.fullName?.trim();
  const phoneNumber = owner.profile?.phoneNumber?.trim();
  const status = mapOwnerRequestStatusToRecordStatus(owner.ownerRequestStatus);

  return {
    id: String(owner.id),
    title: fullName || owner.email,
    subtitle: phoneNumber ? `${owner.email} - ${phoneNumber}` : owner.email,
    owner: phoneNumber || "Chưa cập nhật SĐT",
    status,
    date: owner.updatedAt,
    availableStatuses:
      status === "pending"
        ? (["pending", "active", "rejected"] as RecordStatus[])
        : (["active", "rejected"] as RecordStatus[]),
  };
};

export const useAdminOwnerList = (
  params?: AdminOwnerListQuery,
  enabled = true,
) => {
  return useQuery<PaginatedResponse<LocationRecord>>({
    queryKey: adminOwnerQueryKeys.list(params),
    queryFn: async () => {
      const response = await ownerApi.listOwners(params);
      return {
        data: response.data.map(mapOwnerToRecord),
        meta: response.meta,
      };
    },
    enabled,
    placeholderData: (prev) => prev,
  });
};

export const useUpdateAdminOwnerStatus = () => {
  const queryClient = useQueryClient();
  const { message } = App.useApp();

  return useMutation({
    mutationFn: ({
      userId,
      status,
    }: {
      userId: string;
      status: UpdateAdminOwnerStatus;
    }) => ownerApi.updateOwnerStatus(userId, status),
    onSuccess: async () => {
      message.success("Đã cập nhật trạng thái chủ phòng thành công.");
      await queryClient.invalidateQueries({
        queryKey: adminOwnerQueryKeys.all,
      });
    },
    onError: (error: Error) => {
      message.error(error.message || "Không cập nhật được trạng thái.");
    },
  });
};
