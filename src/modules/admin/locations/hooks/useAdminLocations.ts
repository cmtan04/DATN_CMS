import { createElement, useCallback, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import type { TablePaginationConfig } from "antd/es/table";
import { App, Input } from "antd";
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
  const { message, modal } = App.useApp();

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
      const isLocked = record.status === "locked";
      const nextLocked = !isLocked;
      const nextStatus = nextLocked ? "locked" : "hidden";
      let lockReason = "";

      modal.confirm({
        title: isLocked ? "Mở khóa địa điểm" : "Khóa địa điểm vi phạm",
        content: isLocked
          ? `Bạn có chắc chắn muốn mở khóa địa điểm "${record.title}"? Chủ cơ sở có thể tự bật hoạt động lại.`
          : createElement(
              "div",
              null,
              createElement(
                "p",
                null,
                `Vui lòng nhập lý do khóa địa điểm "${record.title}":`,
              ),
              createElement(Input.TextArea, {
                rows: 3,
                placeholder: "Nhập lý do khóa địa điểm (bắt buộc)",
                onChange: (e) => {
                  lockReason = e.target.value;
                },
              }),
            ),
        okText: isLocked ? "Mở khóa" : "Khóa địa điểm",
        cancelText: "Hủy",
        centered: true,
        okButtonProps: isLocked ? undefined : { danger: true },
        onOk: async () => {
          if (nextLocked && !lockReason.trim()) {
            message.warning("Vui lòng nhập lý do khóa địa điểm.");
            return Promise.reject(new Error("Missing lockReason"));
          }
          await updateStatus.mutateAsync({
            recordId: record.id,
            isLocked: nextLocked,
            lockReason: nextLocked ? lockReason.trim() : undefined,
          });
          setSelectedRecord((prev) =>
            prev?.id === record.id ? { ...prev, status: nextStatus } : prev,
          );
        },
      });
    },
    [message, modal, updateStatus],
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
