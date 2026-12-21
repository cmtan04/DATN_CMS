import { useCallback, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import type { TablePaginationConfig } from "antd/es/table";
import { App } from "antd";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  LocationRecord,
  ListRecordsParams,
  PaginatedResponse,
  RecordStatus,
  SortOrder,
} from "@shared/types";
import { cmsMockService } from "@shared/services";
import { userToolbarConfig, getUserColumns } from "../config";

interface UseAdminUsersOptions {
  onView?: (record: LocationRecord) => void;
  onStatusUpdated?: (id: string, status: RecordStatus) => void;
}

export const useAdminUsers = (options: UseAdminUsersOptions = {}) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { message, modal } = App.useApp();
  const queryClient = useQueryClient();
  const toolbarConfig = userToolbarConfig;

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
      section: "users",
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

  const usersQuery = useQuery<PaginatedResponse<LocationRecord>>({
    queryKey: ["admin-users", queryParams],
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

  const { onView, onStatusUpdated } = options;

  const updateUserStatus = useMutation({
    mutationFn: ({
      recordId,
      nextStatus,
    }: {
      recordId: string;
      nextStatus: RecordStatus;
    }) => cmsMockService.updateRecordStatus("users", recordId, nextStatus),
    onSuccess: async (_, variables) => {
      message.success(
        variables.nextStatus === "locked"
          ? "Đã khóa tài khoản người dùng."
          : "Đã mở khóa tài khoản người dùng.",
      );
      onStatusUpdated?.(variables.recordId, variables.nextStatus);
      await queryClient.invalidateQueries({ queryKey: ["admin-users"] });
    },
    onError: (error: Error) => {
      message.error(error.message || "Không thể cập nhật trạng thái tài khoản.");
    },
  });

  const handleToggleLock = useCallback(
    (record: LocationRecord) => {
      const isLocked = record.status === "locked";
      const nextStatus: RecordStatus = isLocked ? "active" : "locked";

      modal.confirm({
        title: isLocked
          ? "Mở khóa tài khoản người dùng"
          : "Khóa tài khoản người dùng",
        content: isLocked
          ? `Xác nhận mở khóa tài khoản của "${record.title}"?`
          : `Bạn có chắc chắn muốn khóa tài khoản của "${record.title}"? Người dùng này sẽ không thể đăng nhập hoặc đặt phòng trên hệ thống.`,
        okText: isLocked ? "Mở khóa" : "Khóa tài khoản",
        cancelText: "Hủy",
        centered: true,
        okButtonProps: isLocked ? undefined : { danger: true },
        onOk: () => {
          updateUserStatus.mutate({ recordId: record.id, nextStatus });
        },
      });
    },
    [modal, updateUserStatus],
  );

  const columns = useMemo(() => {
    const isUpdating = (id: string) =>
      updateUserStatus.isPending && updateUserStatus.variables?.recordId === id;

    return getUserColumns({
      onView,
      onToggleLock: handleToggleLock,
      isUpdating,
    });
  }, [handleToggleLock, onView, updateUserStatus]);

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
    handleToggleLock,
    isUpdatingUser: updateUserStatus.isPending,
    usersQuery,
  };
};
