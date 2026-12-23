import { useQuery } from "@tanstack/react-query";
import { Alert, App, Button, Card, Space, Tag, Typography } from "antd";
import type { ColumnsType } from "antd/es/table";
import dayjs from "dayjs";
import { useState } from "react";
import { DataTable, DataToolbar, PageHeader } from "@shared/components";
import { useKeepPageInRange, useListParams } from "@shared/hooks";
import type { SectionToolbarConfig } from "@shared/types";
import { extractApiError } from "@shared/utils";
import { useUnlockLocation } from "../../../locations/hooks/useAdminLocationQueries";
import {
  UNLOCK_REQUESTS_MAX_LIMIT,
  unlockRequestsApi,
  unlockRequestsKey,
  type AdminUnlockRequest,
} from "../../api";
import { RejectModal } from "./RejectModal";
import { RequestedLocationDrawer } from "./RequestedLocationDrawer";
import "./styles.scss";

const { Text } = Typography;

const statuses = {
  PENDING: { label: "Đang chờ", color: "orange" },
  APPROVED: { label: "Đã mở khóa", color: "green" },
  REJECTED: { label: "Từ chối", color: "red" },
};

const toolbarConfig: SectionToolbarConfig = {
  searchPlaceholder: "Tìm địa điểm, chủ cơ sở...",
  filters: [
    {
      key: "status",
      placeholder: "Trạng thái",
      width: 150,
      options: [
        ...Object.entries(statuses).map(([value, { label }]) => ({ value, label })),
        { value: "ALL", label: "Tất cả" },
      ],
    },
  ],
  sortOptions: [],
  defaultSort: { sortBy: "createdAt", sortOrder: "DESC" },
};

export function AdminUnlockRequestsPage() {
  const { modal } = App.useApp();
  const list = useListParams(toolbarConfig, UNLOCK_REQUESTS_MAX_LIMIT);
  const status = list.filterValues.status ?? "PENDING";
  const [viewed, setViewed] = useState<AdminUnlockRequest>();
  const [rejectingId, setRejectingId] = useState<number>();

  const params = {
    page: list.page,
    limit: list.limit,
    status: status === "ALL" ? undefined : status,
    search: list.keyword || undefined,
  };
  const requests = useQuery({
    queryKey: [...unlockRequestsKey, "list", params],
    queryFn: () => unlockRequestsApi.list(params),
    placeholderData: (previous) => previous,
  });
  useKeepPageInRange(
    list,
    requests.isPlaceholderData ? undefined : requests.data?.meta.totalPages,
  );
  const readError = requests.isError && (
    <Alert
      type="error"
      showIcon
      title={extractApiError(requests.error, "Không tải được yêu cầu mở khóa.")}
      action={
        <Button
          size="small"
          loading={requests.isFetching}
          onClick={() => void requests.refetch()}
        >
          Thử lại
        </Button>
      }
    />
  );
  const rows = requests.data?.data ?? [];
  // Offline, the read after an action waits: what is shown may be decided already.
  const isStale = requests.fetchStatus !== "idle" || requests.isError;
  // It closes by itself once the request is decided, by anyone.
  const rejecting = rows.find(
    (row) => row.id === rejectingId && row.status === "PENDING",
  );

  const unlock = useUnlockLocation();
  const confirmUnlock = ({ location }: AdminUnlockRequest) => {
    const dialog = modal.confirm({
      title: "Mở khóa địa điểm",
      content: `Mở khóa "${location.name}" và chấp nhận yêu cầu? Địa điểm vẫn ẩn cho tới khi chủ cơ sở bật hoạt động lại.`,
      okText: "Mở khóa",
      cancelText: "Hủy",
      centered: true,
      // The reason of a failure is shown in a message.
      onOk: () => {
        // Closing it now would let the same action be sent again.
        dialog.update({ cancelButtonProps: { disabled: true }, keyboard: false });
        return unlock.mutateAsync(String(location.id)).catch(() => undefined);
      },
    });
  };

  const actionsOf = (row: AdminUnlockRequest) =>
    row.status === "PENDING" && (
      <>
        <Button
          size="small"
          type="primary"
          disabled={isStale || unlock.isPending}
          onClick={() => confirmUnlock(row)}
        >
          Mở khóa
        </Button>
        <Button
          size="small"
          danger
          disabled={isStale || unlock.isPending}
          onClick={() => setRejectingId(row.id)}
        >
          Từ chối
        </Button>
      </>
    );

  const columns: ColumnsType<AdminUnlockRequest> = [
    {
      title: "Địa điểm",
      key: "location",
      width: 210,
      render: (_, { location }) => (
        <div className="unlock-requests-page__text">
          <Text strong>{location.name}</Text>
          <div>
            <Text type="secondary">
              {location.isLocked
                ? `Lý do khóa: ${location.lockReason || "không có lý do được lưu"}`
                : "Hiện không bị khóa"}
            </Text>
          </div>
        </div>
      ),
    },
    {
      title: "Chủ cơ sở",
      key: "owner",
      width: 190,
      render: (_, { owner }) => (
        <div className="unlock-requests-page__text">
          <div>{owner.fullName || "-"}</div>
          {owner.email && <div><Text type="secondary">{owner.email}</Text></div>}
          {owner.phoneNumber && (
            <div><Text type="secondary" className="tabular-nums">{owner.phoneNumber}</Text></div>
          )}
        </div>
      ),
    },
    {
      title: "Lời nhắn",
      key: "message",
      width: 250,
      render: (_, { message, rejectReason }) => (
        <div className="unlock-requests-page__text">
          <div>{message}</div>
          {rejectReason && <Text type="secondary">Lý do từ chối: {rejectReason}</Text>}
        </div>
      ),
    },
    {
      title: "Gửi lúc",
      dataIndex: "createdAt",
      width: 110,
      render: (value: string) => (
        <span className="tabular-nums">{dayjs(value).format("DD/MM/YYYY HH:mm")}</span>
      ),
    },
    {
      title: "Trạng thái",
      dataIndex: "status",
      width: 120,
      render: (value: AdminUnlockRequest["status"]) => (
        <Tag color={statuses[value].color}>{statuses[value].label}</Tag>
      ),
    },
    {
      title: "Thao tác",
      key: "actions",
      fixed: "right",
      width: 130,
      render: (_, row) => (
        <Space orientation="vertical" size={6}>
          <Button size="small" onClick={() => setViewed(row)}>
            Xem địa điểm
          </Button>
          {actionsOf(row)}
        </Space>
      ),
    },
  ];

  return (
    <Space orientation="vertical" size={16} style={{ width: "100%" }}>
      <PageHeader
        title="Yêu cầu mở khóa"
        description="Chủ cơ sở xin mở khóa địa điểm sau khi khắc phục."
        extra={
          requests.data && (
            <Tag color="orange" className="tabular-nums">
              {requests.data.pendingCount} đang chờ
            </Tag>
          )
        }
      />
      <Card>
        <DataToolbar
          config={toolbarConfig}
          keyword={list.keyword}
          filterValues={{ ...list.filterValues, status }}
          onSearchChange={list.onSearchChange}
          onFilterChange={list.onFilterChange}
          onSortChange={list.onSortChange}
        />
        {readError || (
          <DataTable
            columns={columns}
            records={rows}
            paginatedMeta={requests.data?.meta}
            isLoading={requests.isFetching}
            pageSizeOptions={[10, 20, UNLOCK_REQUESTS_MAX_LIMIT]}
            onTableChange={list.onTableChange}
          />
        )}
      </Card>

      {viewed && (
        <RequestedLocationDrawer
          key={viewed.id}
          request={viewed}
          // From the row as it is now: decided meanwhile, it offers nothing.
          actions={
            <Space>
              {rows.filter(({ id }) => id === viewed.id).map((row) => (
                <Space key={row.id}>{actionsOf(row)}</Space>
              ))}
            </Space>
          }
          onClose={() => setViewed(undefined)}
        />
      )}
      {rejecting && (
        <RejectModal
          key={rejecting.id}
          request={rejecting}
          isStale={isStale}
          notice={readError}
          onClose={() => setRejectingId(undefined)}
        />
      )}
    </Space>
  );
}
