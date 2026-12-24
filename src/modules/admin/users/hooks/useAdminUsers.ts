import { useCallback, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import type { TablePaginationConfig } from "antd/es/table";
import { App } from "antd";
import { useQuery } from "@tanstack/react-query";
import type {
  LocationRecord,
  ListRecordsParams,
  PaginatedResponse,
  RecordStatus,
  SortOrder,
} from "@shared/types";
import { axiosClient, cmsMockService } from "@shared/services";
import { isMockModeEnabled } from "@shared/services/mock/mockConfig";
import { useAuth } from "@modules/auth";
import { USER_ROLE_LABEL } from "@modules/auth/utils/role";
import { userToolbarConfig, getUserColumns } from "../config";
import { useUserStatus } from "./useUserStatus";

interface AdminUserApiItem {
  id: number;
  email: string;
  userRole: number;
  status: number;
  createdAt: string;
  profile?: {
    fullName?: string | null;
    phoneNumber?: string | null;
    avatarUrl?: string | null;
  } | null;
}

interface UseAdminUsersOptions {
  onView?: (record: LocationRecord) => void;
  onStatusUpdated?: (id: string, status: RecordStatus) => void;
  /** Failed, or perhaps not: a row read before is not to be trusted. */
  onStatusUnknown?: () => void;
}

export const useAdminUsers = (options: UseAdminUsersOptions = {}) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { message, modal } = App.useApp();
  const { user } = useAuth();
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
    queryKey: ["admin-users", queryParams, user?.id],
    queryFn: async () => {
      if (isMockModeEnabled()) {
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
      }

      const statusParam =
        status === "locked" ? 2 : status === "active" ? 0 : undefined;
      const response = await axiosClient.get<
        PaginatedResponse<AdminUserApiItem>
      >("/admin/users", {
        params: {
          page,
          limit,
          search: keyword || undefined,
          status: statusParam,
          sortOrder,
        },
      });

      const mapped: LocationRecord[] = response.data.data.map((item) => {
        const fullName = item.profile?.fullName?.trim();
        const phone = item.profile?.phoneNumber?.trim();
        return {
          id: String(item.id),
          title: fullName || item.email,
          subtitle: USER_ROLE_LABEL[item.userRole] || "Người dùng",
          owner: phone ? `${item.email} / ${phone}` : item.email,
          thumbnailUrl: item.profile?.avatarUrl ?? undefined,
          status: item.status === 2 ? "locked" : "active",
          date: item.createdAt,
          statusReadonly: user?.id ? String(item.id) === String(user.id) : false,
        };
      });

      return {
        data: mapped,
        meta: response.data.meta,
      };
    },
    placeholderData: (prev) => prev,
  });

  const { onView, onStatusUpdated, onStatusUnknown } = options;

  const { mutate, mutateAsync, isPending, variables } = useUserStatus();
  const [locking, setLocking] = useState<LocationRecord>();

  const handleToggleLock = useCallback(
    (record: LocationRecord) => {
      if (record.statusReadonly || (user?.id && record.id === String(user.id))) {
        message.warning("Không thể tự khóa tài khoản của chính mình.");
        return;
      }
      if (record.status !== "locked") {
        setLocking(record);
        return;
      }
      const dialog = modal.confirm({
        title: "Mở khóa tài khoản người dùng",
        content: `Xác nhận mở khóa tài khoản của "${record.title}"? Yêu cầu mở khóa đang chờ, nếu có, sẽ được chấp nhận.`,
        okText: "Mở khóa",
        cancelText: "Hủy",
        centered: true,
        onOk: () => {
          // Closing it now would let the same action be sent again.
          dialog.update({ cancelButtonProps: { disabled: true }, keyboard: false });
          return mutateAsync({ id: record.id, isLocked: false }).then(
            () => onStatusUpdated?.(record.id, "active"),
            // The reason of a failure is shown in a message.
            () => onStatusUnknown?.(),
          );
        },
      });
    },
    [message, modal, mutateAsync, onStatusUnknown, onStatusUpdated, user],
  );

  /** Undefined while no account is being locked. */
  const lockModal = locking && {
    name: locking.title,
    isSending: isPending,
    onLock: (reason: string) =>
      mutate(
        { id: locking.id, isLocked: true, reason },
        {
          onSuccess: () => {
            setLocking(undefined);
            onStatusUpdated?.(locking.id, "locked");
          },
          onError: () => onStatusUnknown?.(),
        },
      ),
    onClose: () => setLocking(undefined),
  };

  const columns = useMemo(() => {
    const isUpdating = (id: string) => isPending && variables?.id === id;

    return getUserColumns({
      onView,
      onToggleLock: handleToggleLock,
      isUpdating,
    });
  }, [handleToggleLock, isPending, onView, variables]);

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
    isUpdatingUser: isPending,
    lockModal,
    usersQuery,
  };
};
