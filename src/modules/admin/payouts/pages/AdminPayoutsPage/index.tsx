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
import { payoutsApi, payoutsQueryKey, type AdminPayoutRow } from "../../api";
import { PayoutModal } from "../../components/PayoutModal";
import {
  isAutomaticTransfer,
  ownerName,
  payoutSource,
  payoutStatus,
  payoutStatusOptions,
} from "../../status";

const { Text } = Typography;

const toolbarConfig: SectionToolbarConfig = {
  searchable: false,
  filters: [
    {
      key: "status",
      placeholder: "Trạng thái",
      width: 200,
      options: payoutStatusOptions,
    },
  ],
  sortOptions: [],
  defaultSort: { sortBy: "createdAt", sortOrder: "DESC" },
};

const getColumns = (onOpen: (id: number) => void): ColumnsType<AdminPayoutRow> => [
  {
    title: "Mã đơn",
    dataIndex: "bookingCode",
    width: 170,
    render: (code: string | null, { id }) => (
      <Space orientation="vertical" size={0} className="tabular-nums">
        <Text strong style={{ whiteSpace: "nowrap" }}>
          {code ?? "-"}
        </Text>
        <Text type="secondary" style={{ fontSize: 12 }}>
          #{id}
        </Text>
      </Space>
    ),
  },
  { title: "Chủ cơ sở", key: "owner", render: (_, payout) => ownerName(payout) },
  {
    title: "Nguồn tiền",
    dataIndex: "source",
    width: 150,
    render: (source: AdminPayoutRow["source"]) => payoutSource[source],
  },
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
    title: "Tài khoản nhận",
    key: "account",
    width: 180,
    render: (_, payout) =>
      payout.hasBankAccount ? (
        <Space orientation="vertical" size={0}>
          {payout.bankName}
          <Text className="tabular-nums" style={{ fontSize: 12 }}>
            {payout.accountNumberMasked}
          </Text>
        </Space>
      ) : (
        <Text type="secondary">Chưa khai</Text>
      ),
  },
  {
    title: "Trạng thái",
    key: "status",
    width: 180,
    render: (_, payout) => (
      <Tag color={payoutStatus(payout).color}>{payoutStatus(payout).label}</Tag>
    ),
  },
  {
    title: "Thao tác",
    key: "actions",
    fixed: "right",
    width: 100,
    render: (_, { id }) => (
      <Button size="small" icon={<EyeOutlined />} onClick={() => onOpen(id)}>
        Xem
      </Button>
    ),
  },
];

export function AdminPayoutsPage() {
  const { user } = useAuth();
  const list = useListParams(toolbarConfig);
  const [openedId, setOpenedId] = useState<number | null>(null);
  const unconfirmed = useUnconfirmed();

  const params = {
    page: list.page,
    limit: list.limit,
    status: list.filterValues.status,
  };
  const payouts = useQuery({
    queryKey: [...payoutsQueryKey, params],
    queryFn: async () => {
      const page = await payoutsApi.list(params);
      unconfirmed.settle(
        page.data
          .filter(({ status }) => status !== "PENDING" && status !== "FAILED")
          .map(({ id }) => id),
      );
      return page;
    },
    placeholderData: (previous) => previous,
    refetchInterval: ({ state }) =>
      state.data?.data.some(isAutomaticTransfer) ? TRANSFER_POLL_MS : false,
  });
  useKeepPageInRange(
    list,
    payouts.isPlaceholderData ? undefined : payouts.data?.meta.totalPages,
  );
  const columns = useMemo(() => getColumns(setOpenedId), []);

  return (
    <Space orientation="vertical" size={16} style={{ width: "100%" }}>
      <PageHeader
        title="Chi trả chủ cơ sở"
        description="Phần phí hủy và tiền cọc khách không đến mà Chủ cơ sở được nhận."
        extra={
          <Space wrap>
            <ChannelBalance />
            <ApproveAll source="payouts" unconfirmed={unconfirmed} />
          </Space>
        }
      />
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
            // Not on a routine re-read: the table would blink every few seconds.
            isLoading={
              payouts.isLoading ||
              payouts.isPlaceholderData ||
              unconfirmed.isStale(payouts.dataUpdatedAt)
            }
            onTableChange={list.onTableChange}
          />
        )}
      </Card>
      {openedId !== null && (
        <PayoutModal
          key={openedId}
          id={openedId}
          adminId={user?.id}
          unconfirmed={unconfirmed}
          onClose={() => setOpenedId(null)}
        />
      )}
    </Space>
  );
}
