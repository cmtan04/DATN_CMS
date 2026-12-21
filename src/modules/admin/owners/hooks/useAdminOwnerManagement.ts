import { useCallback, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import type { TablePaginationConfig } from "antd/es/table";
import { App } from "antd";
import type { LocationRecord, RecordStatus, SortOrder } from "@shared/types";
import type { AdminOwnerListQuery, AdminOwnerSortBy } from "../types";
import { ownerToolbarConfig, getOwnerColumns } from "../config";
import {
  mapRecordStatusToOwnerQuery,
  mapRecordStatusToUpdateOwnerStatus,
  useAdminOwnerList,
  useUpdateAdminOwnerStatus,
} from "./useAdminOwnerQueries";

interface UseAdminOwnerManagementOptions {
  onViewProfile?: (record: LocationRecord) => void;
}

export const useAdminOwnerManagement = (
  options: UseAdminOwnerManagementOptions = {},
) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { message, modal } = App.useApp();
  const toolbarConfig = ownerToolbarConfig;

  const rawPage = parseInt(searchParams.get("page") || "1", 10);
  const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;

  const rawLimit = parseInt(searchParams.get("limit") || "10", 10);
  const limit = Number.isInteger(rawLimit) && rawLimit > 0 ? rawLimit : 10;

  const sortBy = (searchParams.get("sortBy") ||
    toolbarConfig.defaultSort.sortBy) as AdminOwnerSortBy;
  const rawSortOrder = searchParams.get("sortOrder");
  const sortOrder = (
    rawSortOrder === "ASC" || rawSortOrder === "DESC"
      ? rawSortOrder
      : toolbarConfig.defaultSort.sortOrder
  ) as SortOrder;

  const keyword =
    searchParams.get("search") || searchParams.get("keyword") || "";
  const rawStatus = (searchParams.get("status") as RecordStatus) || undefined;

  const filterValues = useMemo(() => {
    const values: Record<string, string> = {};
    if (rawStatus) {
      values.status = rawStatus;
    }
    return values;
  }, [rawStatus]);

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

  const queryParams: AdminOwnerListQuery = useMemo(
    () => ({
      page,
      limit,
      sortBy,
      sortOrder,
      keyword: keyword || undefined,
      status: mapRecordStatusToOwnerQuery(rawStatus),
    }),
    [page, limit, sortBy, sortOrder, keyword, rawStatus],
  );

  const ownersQuery = useAdminOwnerList(queryParams);
  const updateStatus = useUpdateAdminOwnerStatus();

  const handleStatusChange = useCallback(
    (
      record: LocationRecord,
      nextStatus: RecordStatus,
      onConfirmed?: () => void,
    ) => {
      try {
        const updateStatusVal = mapRecordStatusToUpdateOwnerStatus(nextStatus);

        const isRevoking =
          record.status === "active" && nextStatus === "rejected";
        const isRejecting = nextStatus === "rejected";
        const title = isRevoking
          ? "Thu hồi quyền chủ phòng"
          : isRejecting
            ? "Từ chối hồ sơ chủ phòng"
            : record.status === "pending"
              ? "Duyệt hồ sơ chủ phòng"
              : "Duyệt lại hồ sơ chủ phòng";
        const content = isRevoking
          ? `Bạn có chắc chắn muốn thu hồi quyền chủ phòng của "${record.title}"? Tài khoản này sẽ chuyển sang trạng thái đã từ chối và không còn quyền quản lý cơ sở lưu trú.`
          : isRejecting
            ? `Bạn có chắc chắn muốn từ chối hồ sơ đăng ký chủ phòng của "${record.title}"?`
            : `Xác nhận cấp quyền chủ phòng cho "${record.title}"?`;
        const okText = isRevoking
          ? "Thu hồi"
          : isRejecting
            ? "Từ chối"
            : record.status === "pending"
              ? "Duyệt"
              : "Duyệt lại";

        modal.confirm({
          title,
          content,
          okText,
          cancelText: "Hủy",
          centered: true,
          okButtonProps: isRejecting ? { danger: true } : undefined,
          onOk: () => {
            updateStatus.mutate({ userId: record.id, status: updateStatusVal });
            onConfirmed?.();
          },
        });
      } catch (err: unknown) {
        const errorMessage =
          err instanceof Error ? err.message : "Trạng thái không hợp lệ.";
        message.error(errorMessage);
      }
    },
    [message, modal, updateStatus],
  );

  const { onViewProfile } = options;
  const columns = useMemo(() => {
    const isUpdating = (id: string) =>
      updateStatus.isPending && updateStatus.variables?.userId === id;

    return getOwnerColumns({
      onViewProfile,
      onStatusChange: handleStatusChange,
      isUpdating,
    });
  }, [handleStatusChange, onViewProfile, updateStatus]);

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
    handleStatusChange,
    isUpdatingOwner: updateStatus.isPending,
    ownersQuery,
  };
};
