import { useCallback, useState } from "react";
import {
  Alert,
  App,
  Button,
  Card,
  Descriptions,
  Drawer,
  Space,
  Tag,
  Typography,
} from "antd";
import {
  CheckCircleOutlined,
  ClockCircleOutlined,
  HourglassOutlined,
  LoginOutlined,
  LogoutOutlined,
  QrcodeOutlined,
  UserDeleteOutlined,
} from "@ant-design/icons";
import { useQueryClient } from "@tanstack/react-query";
import dayjs from "dayjs";
import { PageHeader, DataTable, DataToolbar } from "@shared/components";
import { useAuth } from "@modules/auth/hooks";
import { getUserOwnerId } from "@modules/auth/utils/role";
import type { LocationRecord, RecordStatus } from "@shared/types";
import { useConfirmedAction } from "@shared/hooks";
import { formatCurrency, noShowStatus, statusColor, statusLabel } from "@shared/utils";
import { reportNoShow } from "../../api";
import { useOwnerBookings } from "../../hooks";
import {
  QrCheckInOutModal,
  type CheckInOutMode,
} from "../../components/QrCheckInOutModal";
import "./styles.scss";

const extractBookingCode = (record: LocationRecord) =>
  record.title.split(" - ")[0]?.trim() || record.id;

const SUMMARY_ITEMS: Array<{
  status: Extract<RecordStatus, "confirmed" | "checked_in" | "completed" | "pending">;
  label: string;
  icon: React.ReactNode;
}> = [
  {
    status: "confirmed",
    label: "Chờ nhận phòng",
    icon: <ClockCircleOutlined />,
  },
  {
    status: "checked_in",
    label: "Đã check-in",
    icon: <LoginOutlined />,
  },
  {
    status: "completed",
    label: "Hoàn tất",
    icon: <CheckCircleOutlined />,
  },
  {
    status: "pending",
    label: "Chờ xử lý",
    icon: <HourglassOutlined />,
  },
];

export function OwnerBookingsPage() {
  const { user } = useAuth();
  const ownerId = getUserOwnerId(user);
  const queryClient = useQueryClient();

  const [qrState, setQrState] = useState<{
    open: boolean;
    mode: CheckInOutMode;
    bookingCode: string;
    record: LocationRecord | null;
  }>({
    open: false,
    mode: "check-in",
    bookingCode: "",
    record: null,
  });
  const [openedRecord, setDetailRecord] = useState<LocationRecord | null>(null);
  const { message, modal } = App.useApp();
  const { mutateAsync: report } = useConfirmedAction({
    mutationFn: reportNoShow,
    fallback: "Không thể báo khách không đến.",
    refresh: [
      ["owner", "bookings"],
      ["owner", "calendar"],
    ],
    onDone: ({ guestDeadline }) => {
      message.success(
        `Đã báo khách không đến. Khách có thể phản hồi tới ${dayjs(guestDeadline).format("HH:mm DD/MM/YYYY")}.`,
      );
    },
  });

  const handleReportNoShow = useCallback(
    (record: LocationRecord) => {
      const code = extractBookingCode(record);
      const dialog = modal.confirm({
        title: `Báo khách không đến ${code}?`,
        content: (
          <ul style={{ paddingInlineStart: 18, margin: 0 }}>
            <li>Khách có 24 giờ để phản hồi nếu đã đến ở.</li>
            <li>
              Bạn được chia một nửa tiền cọc sau khi hết hạn đó hoặc khi Quản
              trị viên kết luận khách không đến.
            </li>
            <li>Tiền chỉ được chuyển sau khi Quản trị viên duyệt.</li>
            <li>Bạn không tự rút lại được.</li>
          </ul>
        ),
        okText: "Báo khách không đến",
        okButtonProps: { danger: true },
        cancelText: "Quay lại",
        centered: true,
        // The reason of a failure is shown in a message.
        onOk: () => {
          // Closing it now would let the same action be sent again.
          dialog.update({ cancelButtonProps: { disabled: true }, keyboard: false });
          return report(code).catch(() => undefined);
        },
      });
    },
    [modal, report],
  );

  const openQrModal = useCallback(
    (mode: CheckInOutMode, record: LocationRecord | null = null) => {
      setQrState({
        open: true,
        mode,
        bookingCode: record ? extractBookingCode(record) : "",
        record,
      });
    },
    [],
  );

  const closeQrModal = useCallback(() => {
    setQrState((prev) => ({ ...prev, open: false }));
  }, []);

  const handleView = useCallback((record: LocationRecord) => {
    setDetailRecord(record);
  }, []);

  const handleCheckIn = useCallback(
    (record: LocationRecord) => {
      openQrModal("check-in", record);
    },
    [openQrModal],
  );

  const handleCheckOut = useCallback(
    (record: LocationRecord) => {
      openQrModal("check-out", record);
    },
    [openQrModal],
  );

  const {
    toolbarConfig,
    columns,
    keyword,
    status,
    filterValues,
    statusCounts,
    sortBy,
    sortOrder,
    handleSearchChange,
    handleFilterChange,
    handleSortChange,
    handlePaginationChange,
    bookingsQuery,
  } = useOwnerBookings(ownerId, {
    onView: handleView,
    onCheckIn: handleCheckIn,
    onCheckOut: handleCheckOut,
    onReportNoShow: handleReportNoShow,
  });

  // The drawer follows its row, so that it offers no action already taken.
  const row =
    openedRecord &&
    bookingsQuery.data?.data.find(({ id }) => id === openedRecord.id);
  const detailRecord = row || openedRecord;
  const canAct = Boolean(row) && !bookingsQuery.isError;

  const handleQrSuccess = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: ["owner", "bookings"] });
    void queryClient.invalidateQueries({
      queryKey: ["owner", "calendar", "bookings"],
    });
    setDetailRecord(null);
  }, [queryClient]);

  return (
    <div className="owner-bookings-page">
      <PageHeader
        title="Quản lý đặt phòng"
        description="Theo dõi trạng thái nhận/trả phòng và quét QR check-in / check-out tại cơ sở lưu trú"
        extra={
          <Button
            type="primary"
            icon={<QrcodeOutlined />}
            onClick={() => openQrModal("check-in", null)}
          >
            Quét QR Check-in / Check-out
          </Button>
        }
      />

      <div className="owner-bookings-page__summary-grid">
        {SUMMARY_ITEMS.map((item) => {
          const isActive = status === item.status;
          return (
            <button
              key={item.status}
              type="button"
              className={`owner-bookings-page__summary-pill ${
                isActive ? "owner-bookings-page__summary-pill--active" : ""
              }`}
              onClick={() =>
                handleFilterChange("status", isActive ? undefined : item.status)
              }
            >
              <div>
                <div className="owner-bookings-page__summary-label">
                  {item.label}
                </div>
                <div className="owner-bookings-page__summary-count tabular-nums">
                  {statusCounts[item.status]}
                </div>
              </div>
              <span
                className={`owner-bookings-page__summary-icon owner-bookings-page__summary-icon--${item.status}`}
                aria-hidden="true"
              >
                {item.icon}
              </span>
            </button>
          );
        })}
      </div>

      <Card className="owner-bookings-page__card">
        <DataToolbar
          config={toolbarConfig}
          keyword={keyword}
          filterValues={filterValues}
          sortBy={sortBy}
          sortOrder={sortOrder}
          onSearchChange={handleSearchChange}
          onFilterChange={handleFilterChange}
          onSortChange={handleSortChange}
        />

        {bookingsQuery.isError ? (
          <Alert
            type="error"
            message="Không thể tải danh sách đặt phòng."
            showIcon
          />
        ) : (
          <DataTable
            columns={columns}
            records={bookingsQuery.data?.data ?? []}
            paginatedMeta={bookingsQuery.data?.meta}
            isLoading={bookingsQuery.isLoading}
            onTableChange={handlePaginationChange}
          />
        )}
      </Card>

      <QrCheckInOutModal
        open={qrState.open}
        initialMode={qrState.mode}
        initialBookingCode={qrState.bookingCode}
        record={qrState.record}
        onClose={closeQrModal}
        onSuccess={handleQrSuccess}
      />

      <Drawer
        open={Boolean(detailRecord)}
        onClose={() => setDetailRecord(null)}
        title="Chi tiết đặt phòng"
        width={440}
        extra={
          !canAct ? null : detailRecord?.canReportNoShow ? (
            <Button
              danger
              size="small"
              icon={<UserDeleteOutlined />}
              disabled={bookingsQuery.fetchStatus !== "idle"}
              onClick={() => handleReportNoShow(detailRecord)}
            >
              Báo khách không đến
            </Button>
          ) : detailRecord?.status === "confirmed" ? (
            <Button
              type="primary"
              size="small"
              icon={<LoginOutlined />}
              onClick={() => openQrModal("check-in", detailRecord)}
            >
              Check-in
            </Button>
          ) : detailRecord?.status === "checked_in" ? (
            <Button
              size="small"
              icon={<LogoutOutlined />}
              onClick={() => openQrModal("check-out", detailRecord)}
            >
              Check-out
            </Button>
          ) : null
        }
      >
        {detailRecord ? (
          <Space orientation="vertical" size={16} style={{ width: "100%" }}>
            {!canAct && (
              <Alert
                type="warning"
                showIcon
                title="Đơn này không còn trong danh sách đang xem hoặc chưa đọc lại được. Dữ liệu có thể đã cũ."
              />
            )}
            <Descriptions column={1} bordered size="small">
              <Descriptions.Item label="Mã đơn / Khách">
                <Typography.Text strong className="tabular-nums">
                  {detailRecord.title}
                </Typography.Text>
              </Descriptions.Item>
              <Descriptions.Item label="Địa điểm">
                {detailRecord.locationName || detailRecord.subtitle}
              </Descriptions.Item>
              <Descriptions.Item label="Hình thức">
                <Tag color={detailRecord.bookingType === "HOURLY" ? "blue" : "purple"}>
                  {detailRecord.bookingType === "HOURLY" ? "Theo giờ" : "Theo đêm"}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="Trạng thái">
                <Tag color={statusColor[detailRecord.status] || "default"}>
                  {statusLabel[detailRecord.status] || detailRecord.status}
                </Tag>
                {detailRecord.noShowState ? (
                  <Tag color={noShowStatus[detailRecord.noShowState].color}>
                    {noShowStatus[detailRecord.noShowState].label}
                  </Tag>
                ) : null}
              </Descriptions.Item>
              {detailRecord.cancelledByAdmin ? (
                <Descriptions.Item label="Quản trị viên đã hủy">
                  {detailRecord.cancelReason || "-"}
                </Descriptions.Item>
              ) : null}
              <Descriptions.Item label="Nhận / Trả">
                <span className="tabular-nums">
                  {detailRecord.startTime && detailRecord.endTime
                    ? `${dayjs(detailRecord.startTime).format("DD/MM/YYYY HH:mm")} → ${dayjs(detailRecord.endTime).format("DD/MM/YYYY HH:mm")}`
                    : dayjs(detailRecord.date).format("DD/MM/YYYY")}
                </span>
              </Descriptions.Item>
              <Descriptions.Item label="Tổng tiền">
                <Typography.Text strong className="tabular-nums">
                  {detailRecord.amount ? formatCurrency(detailRecord.amount) : "-"}
                </Typography.Text>
              </Descriptions.Item>
            </Descriptions>
          </Space>
        ) : null}
      </Drawer>
    </div>
  );
}
