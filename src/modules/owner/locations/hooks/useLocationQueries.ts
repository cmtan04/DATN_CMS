import axios from "axios";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { App } from "antd";
import { axiosClient } from "@shared/services";
import type {
  LocationRecord,
  PaginatedResponse,
  RecordStatus,
} from "@shared/types";
import type {
  CreateLocationRequest,
  GetLocations,
  LocationListItem,
  UpdateLocationPayload,
} from "../types";
import { locationsApi } from "../api";
import { locationQueryKeys } from "./queryKeys";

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
  const extended = location as LocationListItem & {
    status?: RecordStatus;
    isActive?: boolean;
    isLocked?: boolean;
    quantity?: number;
  };
  const resolvedStatus: RecordStatus = extended.isLocked
    ? "locked"
    : extended.isActive === false
      ? "hidden"
      : extended.status || "active";

  return {
    id: String(location.id),
    title: location.name,
    subtitle: [
      location.type?.name,
      `${location.area} m²`,
      location.address?.district,
      location.address?.province,
    ]
      .filter(Boolean)
      .join(" - "),
    owner: "Chủ địa điểm",
    status: resolvedStatus,
    amount: location.price,
    description: location.description,
    priceUnit: location.priceUnit,
    area: location.area,
    quantity: extended.quantity ?? 1,
    locationTypeId: location.type?.id,
    address: location.address,
    hourlyPrice: location.hourlyPrice,
    nightlyPrice: location.nightlyPrice,
    minHours: location.minHours,
    bufferMinutes: location.bufferMinutes,
    date: location.createdAt,
    thumbnailUrl: resolveMediaUrl(location.thumbnailMedia?.url),
    statusReadonly: Boolean(extended.isLocked),
  };
};

export const useLocationList = (params: GetLocations, enabled = true) => {
  return useQuery<PaginatedResponse<LocationRecord>>({
    queryKey: locationQueryKeys.list(params),
    queryFn: async () => {
      const response = await locationsApi.listLocations(params);
      return {
        data: response.data.map(mapLocationToRecord),
        meta: response.meta,
      };
    },
    enabled,
    placeholderData: (prev) => prev,
  });
};

export const useLocationTypes = (enabled = true) =>
  useQuery({
    queryKey: locationQueryKeys.types,
    queryFn: () => locationsApi.getLocationTypes(),
    enabled,
    refetchOnMount: "always",
  });

export const useLocationServices = (enabled = true) =>
  useQuery({
    queryKey: locationQueryKeys.services,
    queryFn: () => locationsApi.getServices(),
    enabled,
  });

export const useCreateLocationService = () => {
  const queryClient = useQueryClient();
  const { message } = App.useApp();

  return useMutation({
    mutationFn: (name: string) => locationsApi.createService(name),
    onSuccess: async () => {
      message.success("Đã tạo dịch vụ mới.");
      await queryClient.invalidateQueries({
        queryKey: locationQueryKeys.services,
      });
    },
    onError: () => {
      message.error("Không tạo được dịch vụ. Vui lòng thử lại.");
    },
  });
};

export const useCreateLocation = () => {
  const queryClient = useQueryClient();
  const { message } = App.useApp();

  return useMutation({
    mutationFn: (request: CreateLocationRequest) =>
      locationsApi.createLocation(request.payload),
    onSuccess: async () => {
      message.success("Đã tạo địa điểm.");
      await queryClient.invalidateQueries({
        queryKey: locationQueryKeys.all,
      });
    },
    onError: () => {
      message.error(
        "Không tạo được địa điểm. Vui lòng kiểm tra thông tin và thử lại.",
      );
    },
  });
};

export const useUpdateLocation = () => {
  const queryClient = useQueryClient();
  const { message } = App.useApp();

  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string | number;
      payload: UpdateLocationPayload;
    }) => locationsApi.updateLocation(id, payload),
    onSuccess: async () => {
      message.success("Đã cập nhật thông tin địa điểm.");
      await queryClient.invalidateQueries({
        queryKey: locationQueryKeys.all,
      });
    },
    onError: () => {
      message.error(
        "Không thể cập nhật địa điểm. Vui lòng kiểm tra thông tin và thử lại.",
      );
    },
  });
};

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
      await axiosClient.patch(`/owner/location/${recordId}`, {
        isActive: status === "active",
      });
      return { recordId, status };
    },
    onSuccess: async () => {
      message.success("Đã cập nhật trạng thái địa điểm.");
      await queryClient.invalidateQueries({
        queryKey: locationQueryKeys.all,
      });
    },
    onError: (error: unknown) => {
      const apiMsg = axios.isAxiosError(error)
        ? (error.response?.data as { message?: string | string[] } | undefined)?.message
        : undefined;
      const msg = Array.isArray(apiMsg)
        ? apiMsg.join("; ")
        : typeof apiMsg === "string" && apiMsg.trim()
          ? apiMsg
          : "Không thể cập nhật trạng thái địa điểm.";
      message.error(msg);
    },
  });
};
