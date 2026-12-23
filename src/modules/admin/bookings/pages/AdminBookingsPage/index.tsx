import { EyeOutlined, WarningOutlined } from "@ant-design/icons";
import { useQuery } from "@tanstack/react-query";
import { Alert, Button, Card, Space, Tag, Typography } from "antd";
import type { ColumnsType } from "antd/es/table";
import dayjs from "dayjs";
import { useState } from "react";
import { DataTable, DataToolbar, PageHeader } from "@shared/components";
import { useKeepPageInRange, useListParams } from "@shared/hooks";
import type { SectionToolbarConfig } from "@shared/types";
import { extractApiError, formatCurrency, noShowStatus } from "@shared/utils";
import { bookingsApi, bookingsQueryKey, type AdminBookingRow } from "../../api";
import { BookingDrawer } from "../../components/BookingDrawer";
import { CancelBookingModal } from "../../components/CancelBookingModal";
import { DecisionModal } from "../../components/DecisionModal";
import {
  bookingStatuses,
  guestName,
  locationName,
  ownerName,
  statusOf,
  toApiStatus,
} from "../../status";
import "./styles.scss";

const { Text } = Typography;

const toolbarConfig: SectionToolbarConfig = {
  searchPlaceholder: "Tìm mã đơn, khách, chủ cơ sở...",
  filters: [
    { key: "status", placeholder: "Trạng thái", width: 160, options: bookingStatuses },
    {
      key: "noShowState",
      placeholder: "Bước khách không đến",
      width: 210,
      options: Object.entries(noShowStatus).map(([value, { label }]) => ({ value, label })),
    },
  ],
  sortOptions: [
    { label: "Ngày đặt: Mới nhất", value: "date_DESC", sortBy: "date", sortOrder: "DESC" },
    { label: "Ngày đặt: Cũ nhất", value: "date_ASC", sortBy: "date", sortOrder: "ASC" },
    { label: "Tổng tiền: Giảm dần", value: "amount_DESC", sortBy: "amount", sortOrder: "DESC" },
    { label: "Tổng tiền: Tăng dần", value: "amount_ASC", sortBy: "amount", sortOrder: "ASC" },
  ],
  defaultSort: { sortBy: "date", sortOrder: "DESC" },
};

const getColumns = (onOpen: (row: AdminBookingRow) => void): ColumnsType<AdminBookingRow> => [
  {
    title: "Mã đơn / Địa điểm",
    dataIndex: "bookingCode",
    render: (code: string, row) => (
      <Space orientation="vertical" size={0}>
        <Text strong className="tabular-nums">
          {code}
        </Text>
        <Text type="secondary" style={{ fontSize: 12 }}>
          {locationName(row)}
        </Text>
      </Space>
    ),
  },
  { title: "Khách", key: "guest", width: 130, render: (_, row) => guestName(row) },
  { title: "Chủ cơ sở", key: "owner", width: 130, render: (_, row) => ownerName(row) },
  {
    title: "Tổng tiền / Cọc",
    dataIndex: "totalAmount",
    width: 140,
    align: "right",
    render: (amount: number, { depositAmount }) => (
      <Space orientation="vertical" size={0} className="tabular-nums">
        <Text strong>{formatCurrency(amount)}</Text>
        <Text type="secondary" style={{ fontSize: 12 }}>
          {depositAmount ? `Cọc ${formatCurrency(depositAmount)}` : "Chưa cọc"}
        </Text>
      </Space>
    ),
  },
  {
    title: "Ngày đặt",
    dataIndex: "createdAt",
    width: 120,
    render: (value: string) => (
      <span className="tabular-nums">{dayjs(value).format("DD/MM/YYYY HH:mm")}</span>
    ),
  },
  {
    title: "Trạng thái",
    dataIndex: "status",
    width: 150,
    render: (status: number, { noShowState }) => (
      <Space orientation="vertical" size={2}>
        <Tag color={statusOf(status).color}>{statusOf(status).label}</Tag>
        {noShowState && (
          <Tag color={noShowStatus[noShowState].color}>{noShowStatus[noShowState].label}</Tag>
        )}
      </Space>
    ),
  },
  {
    title: "Thao tác",
    key: "actions",
    fixed: "right",
    width: 100,
    render: (_, row) => (
      <Button size="small" icon={<EyeOutlined />} onClick={() => onOpen(row)}>
        Xem
      </Button>
    ),
  },
];

export function AdminBookingsPage() {
  const list = useListParams(toolbarConfig);
  const [opened, setOpened] = useState<AdminBookingRow | null>(null);
  // Kept apart from the list, which may drop the booking while it is handled.
  const [dialog, setDialog] = useState<{
    kind: "cancel" | "decide";
    booking: AdminBookingRow;
  } | null>(null);
  const [columns] = useState(() => getColumns(setOpened));

  const params = {
    page: list.page,
    limit: list.limit,
    search: list.keyword || undefined,
    status: toApiStatus(list.filterValues.status),
    noShowState: list.filterValues.noShowState,
    sortBy: list.sortBy,
    sortOrder: list.sortOrder,
  };
  const bookings = useQuery({
    queryKey: [...bookingsQueryKey, params],
    queryFn: () => bookingsApi.list(params),
    staleTime: 0,
    placeholderData: (previous) => previous,
  });
  useKeepPageInRange(
    list,
    bookings.isPlaceholderData ? undefined : bookings.data?.meta.totalPages,
  );

  // There is no endpoint for one booking: the drawer follows its row.
  const row = opened && bookings.data?.data.find(({ id }) => id === opened.id);
  const current = row || opened;
  const disputed = bookings.data?.meta.disputedCount ?? 0;

  const closeDialog = () => setDialog(null);
  const finish = () => {
    setDialog(null);
    setOpened(null);
  };

  return (
    <div className="admin-bookings-page">
      <PageHeader
        title="Quản lý đặt phòng"
        description="Theo dõi đơn đặt phòng, hủy đơn và xử lý khách không đến"
        extra={
          disputed > 0 && (
            <Button
              icon={<WarningOutlined />}
              onClick={() =>
                list.update({
                  noShowState: "DISPUTED",
                  status: undefined,
                  search: undefined,
                  page: undefined,
                })
              }
            >
              {disputed} đơn tranh chấp chờ kết luận
            </Button>
          )
        }
      />

      <Card className="admin-bookings-page__card">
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
        {bookings.isError && (
          <Alert
            type="error"
            showIcon
            title={extractApiError(bookings.error, "Không tải được danh sách đặt phòng.")}
            action={
              <Button size="small" onClick={() => void bookings.refetch()}>
                Thử lại
              </Button>
            }
          />
        )}
        {(bookings.data || !bookings.isError) && (
          <DataTable
            columns={columns}
            records={bookings.data?.data ?? []}
            paginatedMeta={bookings.data?.meta}
            isLoading={bookings.isLoading || bookings.isPlaceholderData}
            onTableChange={list.onTableChange}
          />
        )}
      </Card>

      {current && (
        <BookingDrawer
          booking={current}
          stale={!row || bookings.isError}
          onCancel={() => setDialog({ kind: "cancel", booking: current })}
          onDecide={() => setDialog({ kind: "decide", booking: current })}
          onClose={() => setOpened(null)}
        />
      )}
      {dialog?.kind === "cancel" && (
        <CancelBookingModal booking={dialog.booking} onClose={closeDialog} onDone={finish} />
      )}
      {dialog?.kind === "decide" && (
        <DecisionModal
          booking={dialog.booking}
          onCancelBooking={() => setDialog({ kind: "cancel", booking: dialog.booking })}
          onClose={closeDialog}
          onDone={finish}
        />
      )}
    </div>
  );
}
