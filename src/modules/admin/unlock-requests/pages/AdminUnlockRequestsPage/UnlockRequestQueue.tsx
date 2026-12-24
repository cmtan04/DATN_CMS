import { useQuery } from "@tanstack/react-query";
import { Alert, App, Button, Card, Space, Tag, Typography } from "antd";
import type { ColumnsType } from "antd/es/table";
import dayjs from "dayjs";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { DataTable, DataToolbar } from "@shared/components";
import { useKeepPageInRange, useListParams } from "@shared/hooks";
import type { SectionToolbarConfig, UnlockRequest } from "@shared/types";
import { extractApiError } from "@shared/utils";
import {
  UNLOCK_REQUESTS_MAX_LIMIT,
  unlockRequestsKey,
  type UnlockRequestApi,
} from "../../api";
import { RejectModal } from "./RejectModal";

const { Text } = Typography;

const statuses = {
  PENDING: { label: "Đang chờ", color: "orange" },
  APPROVED: { label: "Đã mở khóa", color: "green" },
  REJECTED: { label: "Từ chối", color: "red" },
};

const toolbarOf = (searchPlaceholder: string): SectionToolbarConfig => ({
  searchPlaceholder,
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
});

interface UnlockRequestQueueProps<Row extends UnlockRequest> {
  /** Tells the cached lists apart. */
  name: string;
  api: UnlockRequestApi<Row>;
  searchPlaceholder: string;
  /** What is locked, and who asks. */
  subjectColumns: ColumnsType<Row>;
  nameOf: (row: Row) => string;
  rejectNote: string;
  confirm: { title: string; contentOf: (row: Row) => string };
  isUnlocking: boolean;
  onUnlock: (row: Row) => Promise<unknown>;
  /** A closer look before deciding. */
  details?: {
    label: string;
    render: (row: Row, actions: ReactNode, onClose: () => void) => ReactNode;
  };
}

export function UnlockRequestQueue<Row extends UnlockRequest>({
  name,
  api,
  searchPlaceholder,
  subjectColumns,
  nameOf,
  rejectNote,
  confirm,
  isUnlocking,
  onUnlock,
  details,
}: UnlockRequestQueueProps<Row>) {
  const { message, modal } = App.useApp();
  const toolbarConfig = useMemo(() => toolbarOf(searchPlaceholder), [searchPlaceholder]);
  const list = useListParams(toolbarConfig, UNLOCK_REQUESTS_MAX_LIMIT);
  const status = list.filterValues.status ?? "PENDING";
  const [viewed, setViewed] = useState<Row>();
  const [rejectingId, setRejectingId] = useState<number>();

  const params = {
    page: list.page,
    limit: list.limit,
    status: status === "ALL" ? undefined : status,
    search: list.keyword || undefined,
  };
  const requests = useQuery({
    queryKey: [...unlockRequestsKey, name, params],
    queryFn: () => api.list(params),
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

  // The confirmation outlives the render that opened it.
  const canDecide = useRef<(id: number) => boolean>(() => false);
  useEffect(() => {
    canDecide.current = (id) =>
      !isStale && rows.some((row) => row.id === id && row.status === "PENDING");
  });

  const confirmUnlock = (row: Row) => {
    const dialog = modal.confirm({
      title: confirm.title,
      content: confirm.contentOf(row),
      okText: "Mở khóa",
      cancelText: "Hủy",
      centered: true,
      // The reason of a failure is shown in a message.
      onOk: () => {
        if (!canDecide.current(row.id)) {
          message.warning("Danh sách vừa thay đổi. Hãy xem lại trước khi mở khóa.");
          return;
        }
        // Closing it now would let the same action be sent again.
        dialog.update({ cancelButtonProps: { disabled: true }, keyboard: false });
        return onUnlock(row).catch(() => undefined);
      },
    });
  };

  const actionsOf = (row: Row) =>
    row.status === "PENDING" && (
      <>
        <Button
          size="small"
          type="primary"
          disabled={isStale || isUnlocking}
          onClick={() => confirmUnlock(row)}
        >
          Mở khóa
        </Button>
        <Button
          size="small"
          danger
          disabled={isStale || isUnlocking}
          onClick={() => setRejectingId(row.id)}
        >
          Từ chối
        </Button>
      </>
    );

  const columns: ColumnsType<Row> = [
    ...subjectColumns,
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
      key: "createdAt",
      width: 110,
      render: (_, { createdAt }) => (
        <span className="tabular-nums">{dayjs(createdAt).format("DD/MM/YYYY HH:mm")}</span>
      ),
    },
    {
      title: "Trạng thái",
      key: "status",
      width: 120,
      render: (_, row) => (
        <Tag color={statuses[row.status].color}>{statuses[row.status].label}</Tag>
      ),
    },
    {
      title: "Thao tác",
      key: "actions",
      fixed: "right",
      width: 130,
      render: (_, row) => (
        <Space orientation="vertical" size={6}>
          {details && (
            <Button size="small" onClick={() => setViewed(row)}>
              {details.label}
            </Button>
          )}
          {actionsOf(row)}
        </Space>
      ),
    },
  ];

  return (
    <>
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

      {viewed &&
        details?.render(
          viewed,
          // From the row as it is now: decided meanwhile, it offers nothing.
          <Space>
            {rows.filter(({ id }) => id === viewed.id).map((row) => (
              <Space key={row.id}>{actionsOf(row)}</Space>
            ))}
          </Space>,
          () => setViewed(undefined),
        )}
      {rejecting && (
        <RejectModal
          key={rejecting.id}
          name={nameOf(rejecting)}
          note={rejectNote}
          isStale={isStale}
          notice={readError}
          onReject={(reason) => api.reject(rejecting.id, reason)}
          onClose={() => setRejectingId(undefined)}
        />
      )}
    </>
  );
}
