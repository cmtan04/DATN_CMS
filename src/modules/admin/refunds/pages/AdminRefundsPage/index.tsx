import { EyeOutlined } from "@ant-design/icons";
import { useQuery } from "@tanstack/react-query";
import { Alert, Button, Card, Space, Tag, Typography } from "antd";
import type { ColumnsType } from "antd/es/table";
import { useMemo, useState } from "react";
import { useAuth } from "@modules/auth";
import { DataTable, DataToolbar, PageHeader } from "@shared/components";
import { useKeepPageInRange, useListParams, useUnconfirmed } from "@shared/hooks";
import type { SectionToolbarConfig } from "@shared/types";
import { extractApiError, formatCurrency } from "@shared/utils";
import { TRANSFER_POLL_MS } from "../../../transfers/api";
import { ApproveAll } from "../../../transfers/components/ApproveAll";
import { ChannelBalance } from "../../../transfers/components/ChannelBalance";
import { refundsApi, refundsQueryKey, type RefundRow } from "../../api";
import { RefundModal } from "../../components/RefundModal";
import { customerName, refundStatus } from "../../status";

const { Text } = Typography;

const toolbarConfig: SectionToolbarConfig = {
  searchPlaceholder: "Tìm mã đơn, khách, địa điểm, tài khoản...",
  filters: [
    {
      key: "status",
      placeholder: "Trạng thái",
      width: 240,
      options: Object.entries(refundStatus).map(([value, { label }]) => ({
        value,
        label,
      })),
    },
  ],
  sortOptions: [
    { label: "Ngày yêu cầu: Mới nhất", value: "date_DESC", sortBy: "date", sortOrder: "DESC" },
    { label: "Ngày yêu cầu: Cũ nhất", value: "date_ASC", sortBy: "date", sortOrder: "ASC" },
    { label: "Số tiền: Cao nhất", value: "amount_DESC", sortBy: "amount", sortOrder: "DESC" },
    { label: "Số tiền: Thấp nhất", value: "amount_ASC", sortBy: "amount", sortOrder: "ASC" },
  ],
  defaultSort: { sortBy: "date", sortOrder: "DESC" },
};

const getColumns = (onOpen: (refund: RefundRow) => void): ColumnsType<RefundRow> => [
  {
    title: "Mã đơn",
    dataIndex: "bookingCode",
    width: 160,
    render: (code: string | null, refund) => (
      <Space orientation="vertical" size={0} className="tabular-nums">
        <Text strong style={{ whiteSpace: "nowrap" }}>
          {code ?? "-"}
        </Text>
        <Text type="secondary" style={{ fontSize: 12 }}>
          #{refund.id}
        </Text>
      </Space>
    ),
  },
  { title: "Khách hàng", key: "guest", width: 170, render: (_, refund) => customerName(refund) },
  {
    title: "Địa điểm",
    dataIndex: "locationName",
    render: (name: string | null) => name ?? "-",
  },
  {
    title: "Số tiền hoàn",
    dataIndex: "refundAmount",
    width: 170,
    align: "right",
    render: (amount: number, refund) => (
      <Space size={6} className="tabular-nums" style={{ whiteSpace: "nowrap" }}>
        <Text strong>{formatCurrency(amount)}</Text>
        <Text type="secondary">{refund.refundPercentage}%</Text>
      </Space>
    ),
  },
  {
    title: "Tài khoản nhận",
    key: "account",
    width: 180,
    render: (_, refund) =>
      refund.accountNumber ? (
        <Space orientation="vertical" size={0}>
          {refund.bankName}
          <Text className="tabular-nums" style={{ fontSize: 12 }}>
            {refund.accountNumber}
          </Text>
        </Space>
      ) : (
        <Text type="secondary">Khách chưa khai</Text>
      ),
  },
  {
    title: "Trạng thái",
    dataIndex: "status",
    width: 220,
    render: (status: RefundRow["status"]) => (
      <Tag color={refundStatus[status].color}>{refundStatus[status].label}</Tag>
    ),
  },
  {
    title: "Thao tác",
    key: "actions",
    fixed: "right",
    width: 100,
    render: (_, refund) => (
      <Button size="small" icon={<EyeOutlined />} onClick={() => onOpen(refund)}>
        Xem
      </Button>
    ),
  },
];

export function AdminRefundsPage() {
  const { user } = useAuth();
  const list = useListParams(toolbarConfig);
  /** The refund on screen, and when that copy was read. */
  const [opened, setOpened] = useState<{ refund: RefundRow; readAt: number } | null>(null);
  const unconfirmed = useUnconfirmed();

  const params = {
    page: list.page,
    limit: list.limit,
    search: list.keyword || undefined,
    status: list.filterValues.status,
    sortBy: list.sortBy,
    sortOrder: list.sortOrder,
  };
  const refunds = useQuery({
    queryKey: [...refundsQueryKey, params],
    queryFn: async () => {
      const page = await refundsApi.list(params);
      unconfirmed.settle(
        page.data
          .filter(({ status }) => status !== "PENDING" && status !== "FAILED")
          .map(({ id }) => id),
      );
      return page;
    },
    staleTime: 0,
    placeholderData: (previous) => previous,
    refetchInterval: ({ state }) =>
      opened?.refund.status === "PROCESSING" ||
      state.data?.data.some(({ status }) => status === "PROCESSING")
        ? TRANSFER_POLL_MS
        : false,
  });
  useKeepPageInRange(
    list,
    refunds.isPlaceholderData ? undefined : refunds.data?.meta.totalPages,
  );

  const readAt = refunds.dataUpdatedAt;
  // A list kept from an earlier visit may show a hold that is gone.
  const fresh = refunds.isFetchedAfterMount && !refunds.isError;
  const openedAt = fresh ? readAt : 0;
  const columns = useMemo(
    () => getColumns((refund) => setOpened({ refund, readAt: openedAt })),
    [openedAt],
  );

  // There is no endpoint for one refund. A refund may leave the filtered list
  // while it is being handled, so the opened copy is kept, and the newer of
  // the two is shown.
  const row =
    opened && refunds.data?.data.find(({ id }) => id === opened.refund.id);
  const current =
    row && row.updatedAt >= opened.refund.updatedAt ? row : opened?.refund;
  // After an action only a copy read since tells what the API holds.
  const copyReadAt = Math.max(row && fresh ? readAt : 0, opened?.readAt ?? 0);
  const stale =
    opened !== null &&
    (copyReadAt === 0 ||
      unconfirmed.isStale(copyReadAt) ||
      // An answer to a claim is newer than the list, and stands on its own.
      (!fresh && copyReadAt <= readAt));

  return (
    <Space orientation="vertical" size={16} style={{ width: "100%" }}>
      <PageHeader
        title="Đối soát & xử lý hoàn tiền"
        description="Duyệt chuyển tự động, hoặc nhận chuyển tay rồi ghi nhận mã giao dịch."
        extra={
          <Space wrap>
            <ChannelBalance />
            <ApproveAll source="refunds" unconfirmed={unconfirmed} />
          </Space>
        }
      />
      <Card>
        <DataToolbar
          config={toolbarConfig}
          keyword={list.keyword}
          filterValues={list.filterValues}
          sortBy={list.sortBy}
          sortOrder={list.sortOrder}
          onSearchChange={list.onSearchChange}
          onFilterChange={list.onFilterChange}
          onSortChange={list.onSortChange}
        />
        {refunds.isError && (
          <Alert
            type="error"
            showIcon
            title={extractApiError(refunds.error, "Không tải được danh sách hoàn tiền.")}
            action={
              <Button size="small" onClick={() => void refunds.refetch()}>
                Thử lại
              </Button>
            }
          />
        )}
        {(refunds.data || !refunds.isError) && (
          <DataTable
            columns={columns}
            records={refunds.data?.data ?? []}
            paginatedMeta={refunds.data?.meta}
            // Not on a routine re-read: the table would blink every few seconds.
            isLoading={
              refunds.isLoading ||
              refunds.isPlaceholderData ||
              unconfirmed.isStale(readAt)
            }
            onTableChange={list.onTableChange}
          />
        )}
      </Card>
      {current && (
        <RefundModal
          key={current.id}
          refund={current}
          adminId={user?.id}
          stale={stale}
          unconfirmed={unconfirmed}
          onChange={(refund) => setOpened({ refund, readAt: Date.now() })}
          onClose={() => setOpened(null)}
        />
      )}
    </Space>
  );
}
