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

export const mapLocationToRecord = (
  location: LocationListItem,
): LocationRecord => {
  const rawLoc = location as LocationListItem & {
    status?: RecordStatus;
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
    status: (rawLoc.status as RecordStatus) || "active",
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
      status,
    }: {
      recordId: string;
      status: RecordStatus;
    }) => {
      return locationApi.updateLocationStatus(recordId, status);
    },
    onSuccess: async (_, variables) => {
      message.success(
        variables.status === "active"
          ? "Đã kích hoạt địa điểm thành công."
          : "Đã tạm ngưng địa điểm.",
      );
      await queryClient.invalidateQueries({
        queryKey: adminLocationQueryKeys.all,
      });
    },
    onError: (error: Error) => {
      message.error(error.message || "Không thể cập nhật trạng thái địa điểm.");
    },
  });
};
