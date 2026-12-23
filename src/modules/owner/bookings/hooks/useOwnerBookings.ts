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
import {
  RECORD_STATUS_TO_API,
  toContactText,
  toRecordStatus,
  type NoShowState,
} from "@shared/utils";
import { bookingToolbarConfig, getBookingColumns } from "../config";
import type { BookingActionHandlers } from "../config/bookingColumns";

interface OwnerBookingApiItem {
  id: number;
  bookingCode: string;
  bookingType: BookingType;
  locationId: number;
  locationName: string;
  guest: {
    id: number;
    fullName: string | null;
    email: string | null;
    phoneNumber: string | null;
  };
  startDate: string | null;
  endDate: string | null;
  startTime: string | null;
  endTime: string | null;
  roomNumber: number;
  note?: string | null;
  status: number;
  totalAmount: number;
  createdAt: string;
  /** Null when the contact of the guest will not open any more. */
  contactOpensAt: string | null;
  noShowState: NoShowState | null;
  canReportNoShow: boolean;
  cancelledByAdmin: boolean;
  /** Only the reason of an admin. */
  cancelReason: string | null;
}

interface OwnerBookingsApiResponse {
  data: OwnerBookingApiItem[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  statusCounts: {
    created: number;
    pending_payment: number;
    confirmed: number;
    cancelled: number;
    completed: number;
    checked_in: number;
    no_show: number;
  };
}

const mapApiBookingToRecord = (item: OwnerBookingApiItem): LocationRecord => ({
  id: String(item.id),
  title: `${item.bookingCode} - ${item.locationName}`,
  subtitle: item.guest.fullName || item.guest.email || `Khách #${item.guest.id}`,
  owner: item.guest.fullName || item.guest.email || `Khách #${item.guest.id}`,
  contact: toContactText(item.guest, item.contactOpensAt),
  locationName: item.locationName,
  status: toRecordStatus(item.status),
  amount: item.totalAmount,
  bookingType: item.bookingType,
  date: item.createdAt,
  startTime: item.startTime ?? item.startDate ?? undefined,
  endTime: item.endTime ?? item.endDate ?? undefined,
  description: item.note ?? undefined,
  noShowState: item.noShowState,
  canReportNoShow: item.canReportNoShow,
  cancelledByAdmin: item.cancelledByAdmin,
  cancelReason: item.cancelReason,
});

export const useOwnerBookings = (
  ownerId?: string,
  actionHandlers: BookingActionHandlers = {},
) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const mockEnabled = isMockModeEnabled();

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
    if (status) values.status = status;
    if (bookingType) values.bookingType = bookingType;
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
      updateQueryParams({ [key]: value ?? undefined, page: 1 });
    },
    [updateQueryParams],
  );

  const handleSortChange = useCallback(
    (newSortBy: string, newSortOrder: SortOrder) => {
      updateQueryParams({ sortBy: newSortBy, sortOrder: newSortOrder, page: 1 });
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

  const bookingsQuery = useQuery<
    PaginatedResponse<LocationRecord> & {
      statusCounts?: OwnerBookingsApiResponse["statusCounts"];
    }
  >({
    queryKey: ["owner", "bookings", mockEnabled ? "mock" : "live", queryParams],
    queryFn: async () => {
      if (mockEnabled) {
        const records = await cmsMockService.listRecords(queryParams);
        const total = records.length;
        const start = (page - 1) * limit;
        return {
          data: records.slice(start, start + limit),
          meta: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit) || 1,
          },
        };
      }

      const apiStatus = status ? RECORD_STATUS_TO_API[status] : undefined;
      const { data } = await axiosClient.get<OwnerBookingsApiResponse>(
        "/owner/bookings",
        {
          params: {
            page,
            limit,
            sortBy,
            sortOrder,
            ...(apiStatus !== undefined ? { status: apiStatus } : {}),
            ...(bookingType ? { bookingType } : {}),
            ...(keyword ? { search: keyword } : {}),
          },
        },
      );
      return {
        data: data.data.map(mapApiBookingToRecord),
        meta: data.meta,
        statusCounts: data.statusCounts,
      };
    },
    placeholderData: (prev) => prev,
  });

  const allBookingsQuery = useQuery<LocationRecord[]>({
    queryKey: ["owner", "bookings", "counts", ownerId],
    enabled: mockEnabled,
    queryFn: () =>
      cmsMockService.listRecords({
        section: "bookings",
        role: "owner",
        ownerId,
        page: 1,
        limit: 500,
        sortBy: "date",
        sortOrder: "DESC",
        locationTypeId: "",
      }),
  });

  const statusCounts = useMemo(() => {
    if (!mockEnabled && bookingsQuery.data?.statusCounts) {
      const c = bookingsQuery.data.statusCounts;
      return {
        confirmed: c.confirmed ?? 0,
        checked_in: c.checked_in ?? 0,
        completed: c.completed ?? 0,
        pending: (c.created ?? 0) + (c.pending_payment ?? 0),
      };
    }
    const items = allBookingsQuery.data ?? [];
    return {
      confirmed: items.filter((item) => item.status === "confirmed").length,
      checked_in: items.filter((item) => item.status === "checked_in").length,
      completed: items.filter((item) => item.status === "completed").length,
      pending: items.filter((item) => item.status === "pending").length,
    };
  }, [mockEnabled, bookingsQuery.data?.statusCounts, allBookingsQuery.data]);

  const { onView, onCheckIn, onCheckOut, onReportNoShow } = actionHandlers;
  const isReading = bookingsQuery.fetchStatus !== "idle";
  const columns = useMemo(
    () =>
      getBookingColumns({ onView, onCheckIn, onCheckOut, onReportNoShow, isReading }),
    [onView, onCheckIn, onCheckOut, onReportNoShow, isReading],
  );

  return {
    toolbarConfig,
    columns,
    page,
    limit,
    sortBy,
    sortOrder,
    keyword,
    status,
    filterValues,
    statusCounts,
    handleSearchChange,
    handleFilterChange,
    handleSortChange,
    handlePaginationChange,
    bookingsQuery,
  };
};
