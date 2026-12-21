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
  useUpdateLocationStatus,
} from "./useAdminLocationQueries";

export const useAdminLocations = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedRecord, setSelectedRecord] = useState<LocationRecord | null>(
    null,
  );
  const [isDetailOpen, setIsDetailOpen] = useState(false);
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
  const updateStatus = useUpdateLocationStatus();

  const handleOpenDetail = useCallback((record: LocationRecord) => {
    setSelectedRecord(record);
    setIsDetailOpen(true);
  }, []);

  const handleCloseDetail = useCallback(() => {
    setIsDetailOpen(false);
    setSelectedRecord(null);
  }, []);

  const handleToggleStatus = useCallback(
    (record: LocationRecord) => {
      const isActive = record.status === "active";
      const nextStatus = isActive ? "hidden" : "active";

      modal.confirm({
        title: isActive
          ? "Tạm ngưng hoạt động địa điểm"
          : "Tiếp tục hoạt động địa điểm",
        content: isActive
          ? `Bạn có chắc chắn muốn tạm ngưng hoạt động địa điểm "${record.title}"? Địa điểm sẽ tạm ẩn khỏi danh sách tìm kiếm của khách hàng.`
          : `Bạn có chắc chắn muốn tiếp tục hoạt động địa điểm "${record.title}"? Địa điểm sẽ hiển thị trở lại để khách hàng đặt phòng.`,
        okText: isActive ? "Tạm ngưng" : "Tiếp tục hoạt động",
        cancelText: "Hủy",
        centered: true,
        okButtonProps: isActive ? { danger: true } : undefined,
        onOk: () => {
          updateStatus.mutate(
            {
              recordId: record.id,
              status: nextStatus,
            },
            {
              onSuccess: () => {
                setSelectedRecord((prev) =>
                  prev?.id === record.id ? { ...prev, status: nextStatus } : prev,
                );
              },
            },
          );
        },
      });
    },
    [modal, updateStatus],
  );

  const columns = useMemo(() => {
    const isUpdating = (id: string) =>
      updateStatus.isPending && updateStatus.variables?.recordId === id;

    return getAdminLocationColumns({
      onView: handleOpenDetail,
      onToggleStatus: handleToggleStatus,
      isUpdating,
    });
  }, [handleOpenDetail, handleToggleStatus, updateStatus]);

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
    isDetailOpen,
    handleOpenDetail,
    handleCloseDetail,
    handleToggleStatus,
    isUpdatingStatus: updateStatus.isPending,
  };
};

export const useAdminLocationManagement = useAdminLocations;
