import { useCallback, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import type { TablePaginationConfig } from "antd/es/table";
import { App } from "antd";
import type { LocationRecord, SortOrder } from "@shared/types";
import type { GetLocations, SortBy } from "../types";
import { locationToolbarConfig, getLocationColumns } from "../config";
import {
  useLocationList,
  useLocationTypes,
  useUpdateLocationStatus,
} from "./useLocationQueries";

export const useLocationManagement = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<LocationRecord | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [openedRecord, setSelectedRecord] = useState<LocationRecord | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const { message, modal } = App.useApp();

  const { data: locationTypes = [] } = useLocationTypes();

  const toolbarConfig = useMemo(
    () => ({ ...locationToolbarConfig(locationTypes) }),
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
        limit: pagination.pageSize ?? 5,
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

  const locationsQuery = useLocationList(queryParams);
  const updateStatus = useUpdateLocationStatus();
  // The drawer follows its row: an admin may lock or unlock it meanwhile.
  const selectedRecord =
    (openedRecord &&
      locationsQuery.data?.data.find(({ id }) => id === openedRecord.id)) ||
    openedRecord;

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
            { recordId: record.id, status: nextStatus },
            {
              onSuccess: () => {
                setSelectedRecord((prev) =>
                  prev?.id === record.id ? { ...prev, status: nextStatus } : prev,
                );
                message.success(
                  nextStatus === "active"
                    ? "Đã tiếp tục hoạt động địa điểm."
                    : "Đã tạm ngưng hoạt động địa điểm.",
                );
              },
            },
          );
        },
      });
    },
    [message, modal, updateStatus],
  );

  const handleDeleteRecord = useCallback(
    (record: LocationRecord) => {
      modal.confirm({
        title: "Xóa địa điểm",
        content: `Bạn có chắc chắn muốn xóa địa điểm "${record.title}"?`,
        okText: "Xóa",
        cancelText: "Hủy",
        centered: true,
        okButtonProps: { danger: true },
        onOk: () => {
          updateStatus.mutate(
            { recordId: record.id, status: "locked" },
            {
              onSuccess: () => {
                setSelectedRecord((prev) =>
                  prev?.id === record.id ? null : prev,
                );
                setIsDetailOpen((prev) =>
                  selectedRecord?.id === record.id ? false : prev,
                );
                message.success(`Đã xóa mục "${record.title}".`);
              },
            },
          );
        },
      });
    },
    [message, modal, selectedRecord?.id, updateStatus],
  );

  const handleOpenEdit = useCallback((record: LocationRecord) => {
    setEditingRecord(record);
    setIsEditModalOpen(true);
  }, []);

  const handleCloseEdit = useCallback(() => {
    setIsEditModalOpen(false);
    setEditingRecord(null);
  }, []);

  const columns = useMemo(() => {
    const isUpdating = (id: string) =>
      updateStatus.isPending && updateStatus.variables?.recordId === id;

    return getLocationColumns({
      onView: handleOpenDetail,
      onEdit: handleOpenEdit,
      onToggleStatus: handleToggleStatus,
      onRequestUnlock: handleOpenDetail,
      onDelete: handleDeleteRecord,
      isUpdating,
    });
  }, [
    handleDeleteRecord,
    handleOpenDetail,
    handleOpenEdit,
    handleToggleStatus,
    updateStatus,
  ]);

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
    isCreateModalOpen,
    openCreateModal: () => setIsCreateModalOpen(true),
    closeCreateModal: () => setIsCreateModalOpen(false),
    editingRecord,
    isEditModalOpen,
    handleCloseEdit,
    selectedRecord,
    isDetailOpen,
    handleOpenDetail,
    handleCloseDetail,
    handleToggleStatus,
    isUpdatingStatus: updateStatus.isPending,
  };
};
