import { useCallback, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import type { TablePaginationConfig } from "antd/es/table";
import { useQuery } from "@tanstack/react-query";
import type {
  BookingType,
  LocationRecord,
  ListRecordsParams,
  PaginatedResponse,
  RecordStatus,
  SortOrder,
} from "@shared/types";
import { axiosClient, cmsMockService } from "@shared/services";
import { isMockModeEnabled } from "@shared/services/mock/mockConfig";
import { RECORD_STATUS_TO_API, toRecordStatus } from "@shared/utils";
import { adminBookingToolbarConfig, getAdminBookingColumns } from "../config";

interface AdminBookingApiItem {
  id: number;
  bookingCode: string;
  bookingType: BookingType;
  status: number;
  startDate: string;
  endDate: string;
  startTime: string | null;
  endTime: string | null;
  totalAmount: number;
  createdAt: string;
  location: { id: number; name: string | null };
  guest: { id: number; fullName: string | null; email: string | null };
  owner: { id: number | null; fullName: string | null };
}

const mapApiBookingToRecord = (item: AdminBookingApiItem): LocationRecord => ({
  id: String(item.id),
  title: `${item.bookingCode} - ${item.guest.fullName || item.guest.email || `Khách #${item.guest.id}`}`,
  subtitle: item.location.name || `Địa điểm #${item.location.id}`,
  owner: item.owner.fullName ?? "",
  locationName: item.location.name ?? undefined,
  status: toRecordStatus(item.status),
  amount: item.totalAmount,
  bookingType: item.bookingType,
  date: item.createdAt,
  startTime: item.startTime ?? item.startDate,
  endTime: item.endTime ?? item.endDate,
});

interface UseAdminBookingsOptions {
  onView?: (record: LocationRecord) => void;
}

export const useAdminBookings = (options: UseAdminBookingsOptions = {}) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const toolbarConfig = adminBookingToolbarConfig;

  const rawPage = parseInt(searchParams.get("page") || "1", 10);
  const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;

  const rawLimit = parseInt(searchParams.get("limit") || "10", 10);
  const limit = Number.isInteger(rawLimit) && rawLimit > 0 ? rawLimit : 10;

  const sortBy = searchParams.get("sortBy") || toolbarConfig.defaultSort.sortBy;
  const rawSortOrder = searchParams.get("sortOrder");
  const sortOrder = (
    rawSortOrder === "ASC" || rawSortOrder === "DESC"
      ? rawSortOrder
      : toolbarConfig.defaultSort.sortOrder
  ) as SortOrder;

  const keyword =
    searchParams.get("search") || searchParams.get("keyword") || "";
  const status = (searchParams.get("status") as RecordStatus) || undefined;

  const filterValues = useMemo(() => {
    const values: Record<string, string> = {};
    if (status) {
      values.status = status;
    }
    return values;
  }, [status]);

  const updateQueryParams = useCallback(
    (updates: Record<string, string | number | undefined | null>) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          Object.entries(updates).forEach(([key, val]) => {
            if (val === undefined || val === null || val === "") {
              next.delete(key);
            } else {
              next.set(key, String(val));
            }
          });
          return next;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  const handleSearchChange = useCallback(
    (newSearch: string) => {
      updateQueryParams({
        search: newSearch.trim() ? newSearch.trim() : undefined,
        keyword: undefined,
        page: 1,
      });
    },
    [updateQueryParams],
  );

  const handleFilterChange = useCallback(
    (key: string, value?: string | number | null) => {
      updateQueryParams({
        [key]: value ?? undefined,
        page: 1,
      });
    },
    [updateQueryParams],
  );

  const handleSortChange = useCallback(
    (newSortBy: string, newSortOrder: SortOrder) => {
      updateQueryParams({
        sortBy: newSortBy,
        sortOrder: newSortOrder,
        page: 1,
      });
    },
    [updateQueryParams],
  );

  const handlePaginationChange = useCallback(
    (pagination: TablePaginationConfig) => {
      updateQueryParams({
        page: pagination.current ?? 1,
        limit: pagination.pageSize ?? 10,
      });
    },
    [updateQueryParams],
  );

  const queryParams: ListRecordsParams = useMemo(
    () => ({
      section: "bookings",
      role: "admin",
      page,
      limit,
      sortBy,
      sortOrder,
      search: keyword || undefined,
      status,
      locationTypeId: "",
    }),
    [page, limit, sortBy, sortOrder, keyword, status],
  );

  const bookingsQuery = useQuery<PaginatedResponse<LocationRecord>>({
    queryKey: ["admin-bookings", queryParams],
    queryFn: async () => {
      if (!isMockModeEnabled()) {
        const { data } = await axiosClient.get<
          PaginatedResponse<AdminBookingApiItem>
        >("/admin/bookings", {
          params: {
            page,
            limit,
            sortBy,
            sortOrder,
            search: keyword || undefined,
            status: status && RECORD_STATUS_TO_API[status],
          },
        });
        return { data: data.data.map(mapApiBookingToRecord), meta: data.meta };
      }

      const records = await cmsMockService.listRecords(queryParams);
      const total = records.length;
      const start = (page - 1) * limit;
      const paged = records.slice(start, start + limit);

      return {
        data: paged,
        meta: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit) || 1,
        },
      };
    },
    placeholderData: (prev) => prev,
  });

  const { onView } = options;
  const columns = useMemo(
    () => getAdminBookingColumns({ onView }),
    [onView],
  );

  return {
    toolbarConfig,
    columns,
    page,
    limit,
    sortBy,
    sortOrder,
    keyword,
    filterValues,
    handleSearchChange,
    handleFilterChange,
    handleSortChange,
    handlePaginationChange,
    bookingsQuery,
  };
};
