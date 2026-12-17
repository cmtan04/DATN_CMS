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

export const useAdminOwnerManagement = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { message } = App.useApp();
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
    (recordId: string, nextStatus: RecordStatus) => {
      try {
        const updateStatusVal = mapRecordStatusToUpdateOwnerStatus(nextStatus);
        updateStatus.mutate({ userId: recordId, status: updateStatusVal });
      } catch (err: unknown) {
        const errorMessage =
          err instanceof Error ? err.message : "Trạng thái không hợp lệ.";
        message.error(errorMessage);
      }
    },
    [message, updateStatus],
  );

  const columns = useMemo(() => {
    const isUpdating = (id: string) =>
      updateStatus.isPending && updateStatus.variables?.userId === id;

    return getOwnerColumns({
      onViewProfile: (rec: LocationRecord) =>
        message.info(`Xem hồ sơ chủ phòng: ${rec.title}`),
      onStatusChange: handleStatusChange,
      isUpdating,
    });
  }, [handleStatusChange, message, updateStatus]);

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
    ownersQuery,
  };
};
