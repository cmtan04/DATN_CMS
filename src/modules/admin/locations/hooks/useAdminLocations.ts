import { useCallback, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import type { TablePaginationConfig } from "antd/es/table";
import { App } from "antd";
import type { LocationRecord, SortOrder } from "@shared/types";
import type { GetLocations, SortBy } from "../types";
import { adminLocationToolbarConfig, getAdminLocationColumns } from "../config";
import {
  useAdminLocationList,
  useLocationTypes,
  useUnlockLocation,
} from "./useAdminLocationQueries";

export const useAdminLocations = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [openedRecord, setOpenedRecord] = useState<LocationRecord | null>(null);
  const [lockingRecord, setLockingRecord] = useState<LocationRecord | null>(
    null,
  );
  const { modal } = App.useApp();

  const { data: locationTypes = [] } = useLocationTypes();

  const toolbarConfig = useMemo(
    () => adminLocationToolbarConfig(locationTypes),
    [locationTypes],
  );

  // Read Search Params with Defaults
  const rawPage = parseInt(searchParams.get("page") || "1");
  const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;

  const rawLimit = parseInt(searchParams.get("limit") || "5");
  const limit = Number.isInteger(rawLimit) && rawLimit > 0 ? rawLimit : 5;

  const sortBy = (searchParams.get("sortBy") ||
    toolbarConfig.defaultSort.sortBy) as SortBy;
  const rawSortOrder = searchParams.get("sortOrder");
  const sortOrder = (
    rawSortOrder === "ASC" || rawSortOrder === "DESC"
      ? rawSortOrder
      : toolbarConfig.defaultSort.sortOrder
  ) as SortOrder;

  const keyword =
    searchParams.get("search") || searchParams.get("keyword") || "";

  const filterValues = useMemo(() => {
    const values: Record<string, string> = {};
    if (toolbarConfig.filters) {
      toolbarConfig.filters.forEach((f) => {
        const val = searchParams.get(f.key);
        if (val) {
          values[f.key] = val;
        }
      });
    }
    return values;
  }, [searchParams, toolbarConfig.filters]);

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

  const queryParams = useMemo<GetLocations>(
    () => ({
      page,
      limit,
      sortBy,
      sortOrder,
      keyword: keyword || undefined,
      status: filterValues.status,
      locationTypeId: filterValues.locationTypeId,
    }),
    [page, limit, sortBy, sortOrder, keyword, filterValues],
  );

  const locationsQuery = useAdminLocationList(queryParams);
  const unlock = useUnlockLocation();
  const { mutateAsync: unlockLocation } = unlock;

  // The drawer follows its row, so that it never offers to lock a location
  // that is locked already, even when the answer to the action was lost.
  const row =
    openedRecord &&
    locationsQuery.data?.data.find(({ id }) => id === openedRecord.id);
  const selectedRecord = row || openedRecord;
  const isReading = locationsQuery.fetchStatus !== "idle";
  const isDetailOutdated = !row || locationsQuery.isError;
  const isDetailStale =
    isDetailOutdated || isReading;

  const handleCloseDetail = useCallback(() => setOpenedRecord(null), []);
  const handleCloseLock = useCallback(() => setLockingRecord(null), []);

  const handleToggleStatus = useCallback(
    (record: LocationRecord) => {
      if (record.status !== "locked") {
        setLockingRecord(record);
        return;
      }
      const dialog = modal.confirm({
        title: "Mở khóa địa điểm",
        content: `Bạn có chắc chắn muốn mở khóa địa điểm "${record.title}"? Chủ cơ sở có thể tự bật hoạt động lại.`,
        okText: "Mở khóa",
        cancelText: "Hủy",
        centered: true,
        // The reason of a failure is shown in a message.
        onOk: () => {
          // Closing it now would let the same action be sent again.
          dialog.update({ cancelButtonProps: { disabled: true }, keyboard: false });
          return unlockLocation(record.id).catch(() => undefined);
        },
      });
    },
    [modal, unlockLocation],
  );

  const columns = useMemo(
    () =>
      getAdminLocationColumns({
        onView: setOpenedRecord,
        onToggleStatus: handleToggleStatus,
        isUpdating: (id) => unlock.isPending && unlock.variables === id,
        isReading,
      }),
    [handleToggleStatus, unlock.isPending, unlock.variables, isReading],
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
    locationsQuery,
    selectedRecord,
    isDetailStale,
    isDetailOutdated,
    lockingRecord,
    setLockingRecord,
    handleCloseLock,
    handleCloseDetail,
    handleToggleStatus,
  };
};

export const useAdminLocationManagement = useAdminLocations;
