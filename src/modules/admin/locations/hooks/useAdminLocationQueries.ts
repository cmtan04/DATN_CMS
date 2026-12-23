import { useQuery } from "@tanstack/react-query";
import { App } from "antd";
import type {
  LocationRecord,
  PaginatedResponse,
  RecordStatus,
} from "@shared/types";
import { useConfirmedAction } from "@shared/hooks";
import type { GetLocations, LocationListItem } from "../types";
import { locationApi } from "../api";
import { unlockRequestsKey } from "../../unlock-requests/api";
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

export const useUnlockLocation = () => {
  const { message } = App.useApp();

  return useConfirmedAction({
    mutationFn: (id: string) =>
      locationApi.updateLocationStatus(id, { isLocked: false }),
    fallback: "Không thể mở khóa địa điểm.",
    // Unlocking accepts the request waiting for it.
    refresh: [adminLocationQueryKeys.all, unlockRequestsKey],
    onDone: () => {
      message.success("Đã mở khóa địa điểm thành công.");
    },
  });
};
