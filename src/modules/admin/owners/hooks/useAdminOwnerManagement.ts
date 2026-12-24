import { createElement, useCallback, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import type { TablePaginationConfig } from "antd/es/table";
import { App, Input } from "antd";
import { useKeepPageInRange } from "@shared/hooks";
import type { LocationRecord, RecordStatus, SortOrder } from "@shared/types";
import type { AdminOwnerListQuery, AdminOwnerSortBy } from "../types";
import { ownerToolbarConfig, getOwnerColumns } from "../config";
import {
  mapRecordStatusToOwnerQuery,
  mapRecordStatusToUpdateOwnerStatus,
  useAdminOwnerList,
  useUpdateAdminOwnerStatus,
  type OwnerLocationRecord,
} from "./useAdminOwnerQueries";

interface UseAdminOwnerManagementOptions {
  onViewProfile?: (record: LocationRecord) => void;
  onRevoke?: (record: OwnerLocationRecord) => void;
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
  useKeepPageInRange(
    { page, update: updateQueryParams },
    ownersQuery.isPlaceholderData ? undefined : ownersQuery.data?.meta.totalPages,
  );
  const updateStatus = useUpdateAdminOwnerStatus();

  const handleStatusChange = useCallback(
    (
      record: LocationRecord,
      nextStatus: RecordStatus,
      onConfirmed?: (rejectReason?: string) => void,
    ) => {
      if (record.status !== "pending") {
        message.warning("Chỉ có thể duyệt hoặc từ chối hồ sơ đang chờ duyệt.");
        return;
      }

      try {
        const updateStatusVal = mapRecordStatusToUpdateOwnerStatus(nextStatus);
        const isRejecting = nextStatus === "rejected";
        let rejectReason = "";

        const title = isRejecting
          ? "Từ chối hồ sơ chủ phòng"
          : "Duyệt hồ sơ chủ phòng";
        const content = isRejecting
          ? createElement(
              "div",
              null,
              createElement(
                "p",
                null,
                `Vui lòng nhập lý do từ chối hồ sơ đăng ký chủ phòng của "${record.title}":`,
              ),
              createElement(Input.TextArea, {
                rows: 3,
                placeholder: "Nhập lý do từ chối (bắt buộc)",
                onChange: (e) => {
                  rejectReason = e.target.value;
                },
              }),
            )
          : `Xác nhận cấp quyền chủ phòng cho "${record.title}"?`;
        const okText = isRejecting ? "Từ chối" : "Duyệt";

        modal.confirm({
          title,
          content,
          okText,
          cancelText: "Hủy",
          centered: true,
          okButtonProps: isRejecting ? { danger: true } : undefined,
          onOk: async () => {
            if (isRejecting && !rejectReason.trim()) {
              message.warning("Vui lòng nhập lý do từ chối hồ sơ.");
              return Promise.reject(new Error("Missing rejectReason"));
            }
            await updateStatus.mutateAsync({
              userId: record.id,
              status: updateStatusVal,
              rejectReason: isRejecting ? rejectReason.trim() : undefined,
            });
            onConfirmed?.(isRejecting ? rejectReason.trim() : undefined);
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

  const { onViewProfile, onRevoke } = options;
  const columns = useMemo(() => {
    const isUpdating = (id: string) =>
      updateStatus.isPending && updateStatus.variables?.userId === id;

    return getOwnerColumns({
      onViewProfile,
      onStatusChange: handleStatusChange,
      onRevoke,
      isUpdating,
    });
  }, [handleStatusChange, onViewProfile, onRevoke, updateStatus]);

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
