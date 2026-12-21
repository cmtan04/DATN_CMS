import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { App } from "antd";
import type {
  LocationRecord,
  PaginatedResponse,
  RecordStatus,
} from "@shared/types";
import type { GetLocations, LocationListItem } from "../types";
import { locationApi } from "../api";
import { adminLocationQueryKeys } from "./queryKeys";

const resolveMediaUrl = (url?: string | null) => {
  if (!url) {
    return undefined;
  }

  if (/^https?:\/\//i.test(url)) {
    return url;
  }

  const baseURL = import.meta.env.VITE_API_BASE_URL || "";
  return `${baseURL}${url}`;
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

export const mapLocationToRecord = (
  location: LocationListItem,
): LocationRecord => {
  const rawLoc = location as LocationListItem & {
    status?: RecordStatus;
    isLocked?: boolean;
    isActive?: boolean;
    owner?: { fullName?: string; name?: string; email?: string };
    user?: { fullName?: string; email?: string };
  };
  const ownerName =
    rawLoc.owner?.fullName ||
    rawLoc.owner?.name ||
    rawLoc.owner?.email ||
    rawLoc.user?.fullName ||
    rawLoc.user?.email ||
    "Chủ địa điểm";

  const derivedStatus: RecordStatus = rawLoc.isLocked
    ? "locked"
    : rawLoc.isActive === false
      ? "hidden"
      : (rawLoc.status as RecordStatus) || "active";

  return {
    id: String(location.id),
    title: location.name,
    subtitle: [
      location.type?.name,
      location.area ? `${location.area} m²` : null,
      location.address?.district,
      location.address?.province,
    ]
      .filter(Boolean)
      .join(" - "),
    owner: ownerName,
    status: derivedStatus,
    amount: location.price,
    hourlyPrice: location.hourlyPrice,
    nightlyPrice: location.nightlyPrice,
    minHours: location.minHours,
    bufferMinutes: location.bufferMinutes,
    date: location.createdAt,
    thumbnailUrl: resolveMediaUrl(location.thumbnailMedia?.url),
    statusReadonly: false,
  };
};

export const useAdminLocationList = (
  params: GetLocations,
  enabled = true,
) => {
  return useQuery<PaginatedResponse<LocationRecord>>({
    queryKey: adminLocationQueryKeys.list(params),
    queryFn: async () => {
      const response = await locationApi.getAllLocations(params);
      return {
        data: (response.data || []).map(mapLocationToRecord),
        meta: response.meta,
      };
    },
    enabled,
    placeholderData: (prev) => prev,
  });
};

export const useLocationTypes = (enabled = true) =>
  useQuery({
    queryKey: adminLocationQueryKeys.types,
    queryFn: () => locationApi.getLocationTypes(),
    enabled,
    refetchOnMount: "always",
  });

export const useUpdateLocationStatus = () => {
  const queryClient = useQueryClient();
  const { message } = App.useApp();

  return useMutation({
    mutationFn: async ({
      recordId,
      isLocked,
      lockReason,
    }: {
      recordId: string;
      isLocked: boolean;
      lockReason?: string;
    }) => {
      return locationApi.updateLocationStatus(recordId, isLocked, lockReason);
    },
    onSuccess: async (_, variables) => {
      message.success(
        variables.isLocked
          ? "Đã khóa địa điểm thành công."
          : "Đã mở khóa địa điểm thành công.",
      );
      await queryClient.invalidateQueries({
        queryKey: adminLocationQueryKeys.all,
      });
    },
    onError: (error: unknown) => {
      message.error(
        extractApiError(error, "Không thể cập nhật trạng thái địa điểm."),
      );
    },
  });
};
