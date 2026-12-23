import { Alert, Button, Descriptions, Drawer, Space, Tag, Typography } from "antd";
import type { DescriptionsProps } from "antd";
import dayjs from "dayjs";
import { formatCurrency, noShowStatus } from "@shared/utils";
import type { AdminBookingRow } from "../../api";
import { bookingActions, guestName, locationName, ownerName, statusOf } from "../../status";

interface BookingDrawerProps {
  booking: AdminBookingRow;
  /** The booking could not be read again: it may be shown, not acted on. */
  stale: boolean;
  onCancel: () => void;
  onDecide: () => void;
  onClose: () => void;
}

const dateTime = (value: string) => dayjs(value).format("DD/MM/YYYY HH:mm");
const day = (value: string) => dayjs(value).format("DD/MM/YYYY");

const stayOf = ({ startTime, endTime, startDate, endDate }: AdminBookingRow) =>
  startTime && endTime
    ? `${dateTime(startTime)} → ${dateTime(endTime)}`
    : `${day(startDate)} → ${day(endDate)}`;

export function BookingDrawer({ booking, stale, onCancel, onDecide, onClose }: BookingDrawerProps) {
  const actions = bookingActions(booking);
  const status = statusOf(booking.status);
  const { guest, owner, noShowState } = booking;

  const items: DescriptionsProps["items"] = [
    { key: "code", label: "Mã đơn", children: <Typography.Text strong>{booking.bookingCode}</Typography.Text> },
    {
      key: "status",
      label: "Trạng thái",
      children: (
        <Space size={4} wrap>
          <Tag color={status.color}>{status.label}</Tag>
          {noShowState && (
            <Tag color={noShowStatus[noShowState].color}>{noShowStatus[noShowState].label}</Tag>
          )}
        </Space>
      ),
    },
    {
      key: "guest",
      label: "Khách",
      children: (
        <Space orientation="vertical" size={0}>
          {guestName(booking)}
          {guest.fullName && guest.email}
          {guest.phone}
        </Space>
      ),
    },
    { key: "location", label: "Địa điểm", children: locationName(booking) },
    { key: "owner", label: "Chủ cơ sở", children: ownerName(booking) },
    {
      key: "type",
      label: "Hình thức",
      children: booking.bookingType === "HOURLY" ? "Theo giờ" : "Theo đêm",
    },
    { key: "stay", label: "Nhận / trả", children: stayOf(booking) },
    { key: "createdAt", label: "Ngày đặt", children: dateTime(booking.createdAt) },
    { key: "total", label: "Tổng tiền", children: formatCurrency(booking.totalAmount) },
    {
      key: "deposit",
      label: "Tiền cọc đã trả",
      children: booking.depositAmount ? formatCurrency(booking.depositAmount) : "Chưa ghi nhận",
    },
    ...(status.value === "cancelled"
      ? [
          {
            key: "cancelledBy",
            label: "Người hủy",
            children: booking.cancelledByAdmin ? "Quản trị viên" : "Khách hoặc hệ thống",
          },
          { key: "cancelReason", label: "Lý do hủy", children: booking.cancelReason || "-" },
        ]
      : []),
    ...(noShowState
      ? [
          {
            key: "noShow",
            label: "Khách không đến",
            children: `${booking.noShowReportedByOwner ? "Chủ cơ sở báo" : "Hệ thống ghi nhận"}${
              booking.noShowAt ? ` lúc ${dateTime(booking.noShowAt)}` : ""
            }`,
          },
          {
            key: "rate",
            label: "Chủ cơ sở đã báo",
            children: `${owner.reportedNoShowCount} / ${owner.finishedCount} đơn đã kết thúc`,
          },
        ]
      : []),
    ...(booking.arrivalNote
      ? [{ key: "arrivalNote", label: "Lời khách", children: booking.arrivalNote }]
      : []),
  ];

  return (
    <Drawer
      open
      onClose={onClose}
      title="Chi tiết đơn đặt phòng"
      size={520}
      footer={
        !stale &&
        (actions.cancel || actions.decide) && (
          <Space wrap style={{ width: "100%", justifyContent: "flex-end" }}>
            {actions.cancel && (
              <Button danger onClick={onCancel}>
                Hủy đơn
              </Button>
            )}
            {actions.decide && (
              <Button type="primary" onClick={onDecide}>
                Kết luận tranh chấp
              </Button>
            )}
          </Space>
        )
      }
    >
      <Space orientation="vertical" size={16} style={{ width: "100%" }}>
        {stale && (
          <Alert
            type="warning"
            showIcon
            title="Đơn này không còn trong danh sách đang xem hoặc chưa đọc lại được. Dữ liệu có thể đã cũ."
          />
        )}
        <Descriptions column={1} bordered size="small" className="tabular-nums" items={items} />
      </Space>
    </Drawer>
  );
}
