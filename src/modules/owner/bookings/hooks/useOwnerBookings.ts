import { useCallback, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import type { TablePaginationConfig } from "antd/es/table";
import { App } from "antd";
import { useQuery } from "@tanstack/react-query";
import type {
  BookingType,
  LocationRecord,
  ListRecordsParams,
  PaginatedResponse,
  RecordStatus,
  SortOrder,
} from "@shared/types";
import { cmsMockService } from "@shared/services";
import { bookingToolbarConfig, getBookingColumns } from "../config";

export const useOwnerBookings = (ownerId?: string) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { message } = App.useApp();

  const toolbarConfig = bookingToolbarConfig;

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
  const bookingType =
    (searchParams.get("bookingType") as BookingType) || undefined;

  const filterValues = useMemo(() => {
    const values: Record<string, string> = {};
    if (status) {
      values.status = status;
    }
    if (bookingType) {
      values.bookingType = bookingType;
    }
    return values;
  }, [status, bookingType]);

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
      role: "owner",
      ownerId,
      page,
      limit,
      sortBy,
      sortOrder,
      search: keyword || undefined,
      status,
      bookingType,
      locationTypeId: "",
    }),
    [ownerId, page, limit, sortBy, sortOrder, keyword, status, bookingType],
  );

  const bookingsQuery = useQuery<PaginatedResponse<LocationRecord>>({
    queryKey: ["owner-bookings", queryParams],
    queryFn: async () => {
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

  const columns = useMemo(() => {
    return getBookingColumns({
      onView: (rec) => message.info(`Xem chi tiết đặt phòng: ${rec.title}`),
    });
  }, [message]);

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
