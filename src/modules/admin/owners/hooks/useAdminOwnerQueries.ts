import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { App } from "antd";
import type {
  LocationRecord,
  PaginatedResponse,
  RecordStatus,
} from "@shared/types";
import type {
  AdminOwner,
  AdminOwnerApplication,
  AdminOwnerListQuery,
  UpdateAdminOwnerStatus,
} from "../types";
import { ownerApi } from "../api";
import { adminOwnerQueryKeys } from "./queryKeys";

export type OwnerLocationRecord = LocationRecord & {
  application?: AdminOwnerApplication | null;
  fullName?: string;
  /** An approved owner who still has the role. */
  canRevoke: boolean;
};

const extractApiError = (error: unknown, fallback: string): string => {
  const msg = (
    error as { response?: { data?: { message?: string | string[] } } }
  )?.response?.data?.message;
  if (Array.isArray(msg) && msg.length > 0) return msg.join(", ");
  if (typeof msg === "string" && msg.trim()) return msg;
  if (error instanceof Error && error.message) return error.message;
  return fallback;
};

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

export const mapOwnerToRecord = (owner: AdminOwner): OwnerLocationRecord => {
  const fullName = owner.profile?.fullName?.trim();
  const phoneNumber = owner.profile?.phoneNumber?.trim();
  const status = mapOwnerRequestStatusToRecordStatus(owner.ownerRequestStatus);

  return {
    id: String(owner.id),
    title: fullName || owner.email,
    subtitle: owner.email,
    owner: phoneNumber || "Chưa cập nhật",
    thumbnailUrl: owner.profile?.avatarUrl,
    status,
    date: owner.updatedAt,
    application: owner.application ?? null,
    fullName: fullName || undefined,
    canRevoke: Number(owner.userRole) === 1 && status === "active",
    availableStatuses:
      status === "pending"
        ? (["pending", "active", "rejected"] as RecordStatus[])
        : [],
  };
};

export const useAdminOwnerList = (
  params?: AdminOwnerListQuery,
  enabled = true,
) => {
  return useQuery<PaginatedResponse<OwnerLocationRecord>>({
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
      rejectReason,
    }: {
      userId: string;
      status: UpdateAdminOwnerStatus;
      rejectReason?: string;
    }) => ownerApi.updateOwnerStatus(userId, status, rejectReason),
    onSuccess: async () => {
      message.success("Đã cập nhật trạng thái chủ phòng thành công.");
      await queryClient.invalidateQueries({
        queryKey: adminOwnerQueryKeys.all,
      });
    },
    onError: (error: unknown) => {
      message.error(
        extractApiError(error, "Không cập nhật được trạng thái."),
      );
    },
  });
};
