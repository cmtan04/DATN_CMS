import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { App } from "antd";
import type {
  CmsSection,
  ListRecordsParams,
  RecordStatus,
  UserRole,
} from "@shared/types";
import type {
  AdminHost,
  AdminHostStatusQuery,
  CreateLocationRequest,
  LocationListItem,
} from "../types";
import { hostsApi, locationsApi, recordsApi } from "../api";
import { recordsQueryKeys } from "./queryKeys";

export const useCmsRecords = (params: ListRecordsParams, enabled = true) =>
  useQuery({
    queryKey:
      params.section === "locations"
        ? recordsQueryKeys.locations(params.role)
        : params.section === "hosts"
          ? recordsQueryKeys.hosts(mapRecordStatusToHostQuery(params.status))
          : recordsQueryKeys.records(params),
    queryFn: async () => {
      if (params.section === "hosts") {
        const hosts = await hostsApi.listHosts(
          mapRecordStatusToHostQuery(params.status),
        );
        const keyword = params.search?.trim().toLowerCase();

        return hosts.map(mapHostToRecord).filter((host) => {
          if (!keyword) {
            return true;
          }

          return [host.title, host.subtitle, host.owner].some((value) =>
            value.toLowerCase().includes(keyword),
          );
        });
      }

      if (params.section !== "locations") {
        return await recordsApi.listRecords(params);
      }

      const response = await locationsApi.listLocations(params.role);
      const keyword = params.search?.trim().toLowerCase();

      return response.data
        .map((location) => mapLocationToRecord(location, params.role))
        .filter((loc) => !params.status || loc.status === params.status)
        .filter((loc) => {
          if (!keyword) {
            return true;
          }

          return [loc.title, loc.subtitle, loc.owner].some((value) =>
            value.toLowerCase().includes(keyword),
          );
        });
    },
    enabled,
  });

export const useAdminHosts = (status?: AdminHostStatusQuery) =>
  useQuery({
    queryKey: recordsQueryKeys.hosts(status),
    queryFn: () => hostsApi.listHosts(status),
  });

export const useLocationTypes = (enabled = true) =>
  useQuery({
    queryKey: recordsQueryKeys.locationTypes(),
    queryFn: () => locationsApi.getLocationTypes(),
    enabled,
    refetchOnMount: "always",
  });

export const useLocationServices = (enabled = true) =>
  useQuery({
    queryKey: recordsQueryKeys.locationServices(),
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
        queryKey: recordsQueryKeys.locationServices(),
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
        queryKey: recordsQueryKeys.locationsRoot(),
      });
      await queryClient.invalidateQueries({
        queryKey: recordsQueryKeys.recordsRoot(),
      });
      await queryClient.invalidateQueries({
        queryKey: recordsQueryKeys.dashboardRoot(),
      });
      await queryClient.invalidateQueries({
        queryKey: recordsQueryKeys.reportsRoot(),
      });
    },
    onError: () => {
      message.error(
        "Không tạo được địa điểm. Vui lòng kiểm tra thông tin và thử lại.",
      );
    },
  });
};

export const useUpdateRecordStatus = (section: CmsSection) => {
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
      if (section === "hosts") {
        const hostStatus = mapRecordStatusToUpdateHostStatus(status);
        const host = await hostsApi.updateHostStatus(recordId, hostStatus);
        return mapHostToRecord(host);
      }

      return await recordsApi.updateRecordStatus(section, recordId, status);
    },
    onSuccess: async () => {
      message.success("Đã cập nhật trạng thái.");
      await queryClient.invalidateQueries({
        queryKey: recordsQueryKeys.hostsRoot(),
      });
      await queryClient.invalidateQueries({
        queryKey: recordsQueryKeys.recordsRoot(),
      });
      await queryClient.invalidateQueries({
        queryKey: recordsQueryKeys.dashboardRoot(),
      });
      await queryClient.invalidateQueries({
        queryKey: recordsQueryKeys.reportsRoot(),
      });
    },
    onError: (error: Error) => {
      message.error(error.message);
    },
  });
};

export const useUpdateHostStatus = () => {
  const queryClient = useQueryClient();
  const { message } = App.useApp();

  return useMutation({
    mutationFn: ({
      recordId,
      status,
    }: {
      recordId: string;
      status: "approved" | "rejected";
    }) => hostsApi.updateHostStatus(recordId, status),
    onSuccess: async () => {
      message.success("Đã cập nhật trạng thái chủ phòng.");
      await queryClient.invalidateQueries({
        queryKey: recordsQueryKeys.hostsRoot(),
      });
    },
    onError: (error: Error) => {
      message.error(error.message);
    },
  });
};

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

const mapLocationToRecord = (location: LocationListItem, role: UserRole) => ({
  id: String(location.id),
  title: location.name,
  subtitle: [
    location.type?.name,
    `${location.area} m2`,
    location.address?.district,
    location.address?.province,
  ]
    .filter(Boolean)
    .join(" - "),
  owner: role === "host" ? "Chủ địa điểm" : `Owner #${location.id}`,
  status: "active" as const,
  amount: location.price,
  date: location.createdAt,
  thumbnailUrl: resolveMediaUrl(location.thumbnailMedia?.url),
  statusReadonly: true,
});

const mapHostRequestStatusToRecordStatus = (status: number): RecordStatus => {
  if (status === 1) {
    return "pending";
  }

  if (status === 2) {
    return "active";
  }

  return "rejected";
};

const mapRecordStatusToHostQuery = (
  status?: RecordStatus,
): AdminHostStatusQuery | undefined => {
  if (status === "pending") {
    return "pending";
  }

  if (status === "active") {
    return "approved";
  }

  if (status === "rejected") {
    return "rejected";
  }

  return undefined;
};

const mapRecordStatusToUpdateHostStatus = (
  status: RecordStatus,
): "approved" | "rejected" => {
  if (status === "active") {
    return "approved";
  }

  if (status === "rejected") {
    return "rejected";
  }

  throw new Error("Trạng thái chủ phòng không hợp lệ.");
};

const mapHostToRecord = (host: AdminHost) => {
  const fullName = host.profile?.fullName?.trim();
  const phoneNumber = host.profile?.phoneNumber?.trim();
  const status = mapHostRequestStatusToRecordStatus(host.ownerRequestStatus);

  return {
    id: String(host.id),
    title: fullName || host.email,
    subtitle: phoneNumber ? `${host.email} - ${phoneNumber}` : host.email,
    owner: phoneNumber || "Chưa cập nhật số điện thoại",
    status,
    date: host.updatedAt,
    availableStatuses:
      status === "pending"
        ? (["pending", "active", "rejected"] as RecordStatus[])
        : (["active", "rejected"] as RecordStatus[]),
  };
};
