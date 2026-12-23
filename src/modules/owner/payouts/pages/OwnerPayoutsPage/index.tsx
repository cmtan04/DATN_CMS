import { useQuery } from "@tanstack/react-query";
import { Alert, Button, Card, Col, Flex, Row, Skeleton, Space, Tag, Typography } from "antd";
import type { ColumnsType } from "antd/es/table";
import dayjs from "dayjs";
import { useState } from "react";
import { DataTable, DataToolbar, KpiMetricCard, PageHeader } from "@shared/components";
import { useKeepPageInRange, useListParams } from "@shared/hooks";
import type { SectionToolbarConfig } from "@shared/types";
import { extractApiError, formatCurrency } from "@shared/utils";
import {
  bankAccountKey,
  ownerPayoutsApi,
  ownerPayoutsKey,
  type OwnerPayout,
  type OwnerPayoutStatus,
} from "../../api";
import { BankAccountModal } from "../../components/BankAccountModal";

const { Text } = Typography;

const payoutStatus: Record<OwnerPayoutStatus, { label: string; color: string }> = {
  PENDING: { label: "Chờ chi", color: "gold" },
  PROCESSING: { label: "Đang chuyển", color: "blue" },
  PAID: { label: "Đã nhận", color: "green" },
};

const toolbarConfig: SectionToolbarConfig = {
  searchable: false,
  filters: [
    {
      key: "status",
      placeholder: "Trạng thái",
      width: 200,
      options: Object.entries(payoutStatus).map(([value, { label }]) => ({ value, label })),
    },
  ],
  sortOptions: [],
  defaultSort: { sortBy: "createdAt", sortOrder: "DESC" },
};

const columns: ColumnsType<OwnerPayout> = [
  {
    title: "Mã đơn",
    dataIndex: "bookingCode",
    width: 170,
    render: (code: string | null) => (
      <Text strong className="tabular-nums" style={{ whiteSpace: "nowrap" }}>
        {code ?? "-"}
      </Text>
    ),
  },
  { title: "Địa điểm", dataIndex: "locationName", render: (name: string | null) => name ?? "-" },
  {
    title: "Số tiền",
    dataIndex: "amount",
    width: 140,
    align: "right",
    render: (amount: number) => (
      <Text strong className="tabular-nums" style={{ whiteSpace: "nowrap" }}>
        {formatCurrency(amount)}
      </Text>
    ),
  },
  {
    title: "Trạng thái",
    dataIndex: "status",
    width: 130,
    render: (status: OwnerPayoutStatus) => (
      <Tag color={payoutStatus[status].color}>{payoutStatus[status].label}</Tag>
    ),
  },
  {
    title: "Tài khoản nhận",
    dataIndex: "accountNumberMasked",
    width: 140,
    render: (account: string | null) => <span className="tabular-nums">{account ?? "-"}</span>,
  },
  {
    title: "Mã giao dịch",
    dataIndex: "transferReference",
    width: 180,
    render: (reference: string | null) => reference ?? "-",
  },
  {
    title: "Thời gian",
    key: "time",
    width: 190,
    render: (_, { paidAt, createdAt }) => (
      <span className="tabular-nums" style={{ whiteSpace: "nowrap" }}>
        {paidAt ? "Nhận" : "Tạo"} {dayjs(paidAt ?? createdAt).format("DD/MM/YYYY HH:mm")}
      </span>
    ),
  },
];

function BankAccountCard() {
  const [editing, setEditing] = useState(false);
  const account = useQuery({
    queryKey: bankAccountKey,
    queryFn: ownerPayoutsApi.bankAccount,
  });
  const { data } = account;

  return (
    <Card title="Tài khoản nhận tiền">
      {account.isError && (
        <Alert
          type="error"
          showIcon
          title={extractApiError(account.error, "Không tải được tài khoản nhận tiền.")}
          action={
            <Button size="small" onClick={() => void account.refetch()}>
              Thử lại
            </Button>
          }
        />
      )}
      {account.isLoading && <Skeleton active paragraph={{ rows: 1 }} title={false} />}
      {data && (
        <Flex justify="space-between" align="center" gap={12} wrap>
          <div>
            <Text strong className="tabular-nums">
              {data.bankName} {data.accountNumberMasked}
            </Text>
            <div>{data.accountHolder}</div>
            <Text type="secondary" className="tabular-nums">
              Cập nhật {dayjs(data.changedAt).format("DD/MM/YYYY HH:mm")}
            </Text>
          </div>
          <Button onClick={() => setEditing(true)}>Đổi tài khoản</Button>
        </Flex>
      )}
      {data === null && (
        <Alert
          type="warning"
          showIcon
          title="Bạn chưa khai tài khoản. Cần có tài khoản để nhận tiền phí hủy và tiền khách không đến."
          action={
            <Button type="primary" onClick={() => setEditing(true)}>
              Khai tài khoản
            </Button>
          }
        />
      )}
      {editing && data !== undefined && (
        <BankAccountModal current={data} onClose={() => setEditing(false)} />
      )}
    </Card>
  );
}

export function OwnerPayoutsPage() {
  const list = useListParams(toolbarConfig);
  const params = {
    page: list.page,
    limit: list.limit,
    status: list.filterValues.status,
  };
  const payouts = useQuery({
    queryKey: [...ownerPayoutsKey, params],
    queryFn: () => ownerPayoutsApi.list(params),
    placeholderData: (previous) => previous,
  });
  useKeepPageInRange(
    list,
    payouts.isPlaceholderData ? undefined : payouts.data?.meta.totalPages,
  );
  const summary = payouts.data?.summary;
  const total = (value?: number) => (value === undefined ? "-" : formatCurrency(value));

  return (
    <Space orientation="vertical" size={16} style={{ width: "100%" }}>
      <PageHeader
        title="Chi trả"
        description="Phần bạn được chia từ phí hủy phòng và tiền cọc của khách không đến."
      />
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={8}>
          <KpiMetricCard label="Chờ chi" value={total(summary?.pendingAmount)} tone="orange" />
        </Col>
        <Col xs={24} sm={8}>
          <KpiMetricCard label="Đang chuyển" value={total(summary?.processingAmount)} tone="blue" />
        </Col>
        <Col xs={24} sm={8}>
          <KpiMetricCard label="Đã nhận" value={total(summary?.paidAmount)} tone="green" />
        </Col>
      </Row>
      <BankAccountCard />
      <Card>
        <DataToolbar
          config={toolbarConfig}
          filterValues={list.filterValues}
          onSearchChange={list.onSearchChange}
          onFilterChange={list.onFilterChange}
          onSortChange={list.onSortChange}
        />
        {payouts.isError && (
          <Alert
            type="error"
            showIcon
            title={extractApiError(payouts.error, "Không tải được danh sách chi trả.")}
            action={
              <Button size="small" onClick={() => void payouts.refetch()}>
                Thử lại
              </Button>
            }
          />
        )}
        {(payouts.data || !payouts.isError) && (
          <DataTable
            columns={columns}
            records={payouts.data?.data ?? []}
            paginatedMeta={payouts.data?.meta}
            isLoading={payouts.isFetching}
            onTableChange={list.onTableChange}
          />
        )}
      </Card>
    </Space>
  );
}
