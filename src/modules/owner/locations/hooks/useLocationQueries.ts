import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { App } from "antd";
import type { UploadFile } from "antd";
import { useConfirmedAction } from "@shared/hooks";
import { axiosClient } from "@shared/services";
import { extractApiError } from "@shared/utils";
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
import { uploadLocationMedia } from "../utils/createLocationRequest";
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
    maxGuestCount: location.maxGuestCount,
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

/** Read once each time the form opens: a refetch would undo what was typed. */
export const useLocationDetail = (id: string | undefined, enabled: boolean) =>
  useQuery({
    queryKey: locationQueryKeys.form(id),
    queryFn: () => locationsApi.getLocationDetail(id!),
    enabled: enabled && Boolean(id),
    retry: false,
    staleTime: Infinity,
    gcTime: 0,
  });

/** Why a location is locked, and what became of the last request. */
export const useLocationLock = (id: string) =>
  useQuery({
    queryKey: locationQueryKeys.lock(id),
    queryFn: () => locationsApi.getLocationDetail(id),
    staleTime: 0,
  });

export const useRequestUnlock = (id: string, onDone: () => void) => {
  const { message } = App.useApp();

  return useConfirmedAction({
    mutationFn: (text: string) => locationsApi.requestUnlock(id, text),
    fallback: "Không gửi được yêu cầu mở khóa.",
    refresh: [locationQueryKeys.all],
    onDone: () => {
      message.success("Đã gửi yêu cầu mở khóa.");
      onDone();
    },
  });
};

export const useCreateLocation = () => {
  const queryClient = useQueryClient();
  const { message } = App.useApp();

  return useMutation({
    mutationFn: async ({ payload, images }: CreateLocationRequest) =>
      locationsApi.createLocation({
        ...payload,
        media: await uploadLocationMedia(images),
      }),
    onSuccess: async () => {
      message.success("Đã tạo địa điểm.");
      await queryClient.invalidateQueries({
        queryKey: locationQueryKeys.all,
      });
    },
    onError: (error: unknown) => {
      message.error(
        extractApiError(
          error,
          "Không tạo được địa điểm. Vui lòng kiểm tra thông tin và thử lại.",
        ),
      );
    },
  });
};

export const useUpdateLocation = () => {
  const queryClient = useQueryClient();
  const { message } = App.useApp();

  return useMutation({
    mutationFn: async ({
      id,
      payload,
      images,
    }: {
      id: string | number;
      payload: UpdateLocationPayload;
      /** Only when they changed. */
      images?: UploadFile[];
    }) =>
      locationsApi.updateLocation(
        id,
        images
          ? { ...payload, media: await uploadLocationMedia(images) }
          : payload,
      ),
    onSuccess: async () => {
      message.success("Đã cập nhật thông tin địa điểm.");
      await queryClient.invalidateQueries({
        queryKey: locationQueryKeys.all,
      });
    },
    onError: (error: unknown) => {
      message.error(
        extractApiError(
          error,
          "Không thể cập nhật địa điểm. Vui lòng kiểm tra thông tin và thử lại.",
        ),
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
      message.error(
        extractApiError(error, "Không thể cập nhật trạng thái địa điểm."),
      );
    },
  });
};
