import { EyeOutlined } from "@ant-design/icons";
import { useQuery } from "@tanstack/react-query";
import { Alert, Button, Card, Space, Tag, Typography } from "antd";
import type { ColumnsType } from "antd/es/table";
import { useMemo, useState } from "react";
import { useAuth } from "@modules/auth";
import { DataTable, DataToolbar, PageHeader } from "@shared/components";
import { useKeepPageInRange, useListParams } from "@shared/hooks";
import type { SectionToolbarConfig } from "@shared/types";
import { extractApiError, formatCurrency } from "@shared/utils";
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
      <Text strong className="tabular-nums" style={{ whiteSpace: "nowrap" }}>
        {code ?? `#${refund.id}`}
      </Text>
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
  const [opened, setOpened] = useState<RefundRow | null>(null);
  const [refused, setRefused] = useState(false);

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
    queryFn: () => refundsApi.list(params),
    placeholderData: (previous) => previous,
  });
  // Also true while offline: the read is then paused, not fetching.
  const reading = refunds.fetchStatus !== "idle";
  useKeepPageInRange(
    list,
    refunds.isPlaceholderData ? undefined : refunds.data?.meta.totalPages,
  );

  const open = (refund: RefundRow) => {
    setRefused(false);
    setOpened(refund);
  };
  const columns = useMemo(() => getColumns(open), []);

  // There is no endpoint for one refund. A refund may leave the filtered list
  // while it is being handled, so the opened copy is kept, and the newer of
  // the two is shown.
  const row = opened && refunds.data?.data.find(({ id }) => id === opened.id);
  const current = row && row.updatedAt >= opened.updatedAt ? row : opened;
  // After a failed action only a freshly loaded row tells what the API holds.
  const stale = refused && (!row || reading || refunds.isError);

  return (
    <Space orientation="vertical" size={16} style={{ width: "100%" }}>
      <PageHeader
        title="Đối soát & xử lý hoàn tiền"
        description="Nhận yêu cầu, chuyển khoản cho khách rồi ghi nhận mã giao dịch."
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
        {refunds.isError ? (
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
        ) : (
          <DataTable
            columns={columns}
            records={refunds.data?.data ?? []}
            paginatedMeta={refunds.data?.meta}
            isLoading={reading}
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
          onChange={open}
          onClose={() => setOpened(null)}
          onError={() => setRefused(true)}
        />
      )}
    </Space>
  );
}
