import type { ColumnsType } from "antd/es/table";
import { Button, Space, Tag, Tooltip, Typography } from "antd";
import {
  CheckCircleOutlined,
  ClockCircleOutlined,
  EyeOutlined,
  LoginOutlined,
  LogoutOutlined,
  UserDeleteOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";
import type { LocationRecord, RecordStatus } from "@shared/types";
import { formatCurrency, noShowStatus, statusColor, statusLabel } from "@shared/utils";

export interface BookingActionHandlers {
  onView?: (record: LocationRecord) => void;
  onCheckIn?: (record: LocationRecord) => void;
  onCheckOut?: (record: LocationRecord) => void;
  onReportNoShow?: (record: LocationRecord) => void;
  /** The rows are being read again: a report may be in them already. */
  isReading?: boolean;
}

const renderStatusTag = (value: RecordStatus) => {
  if (value === "checked_in") {
    return (
      <Tag color="cyan" icon={<LoginOutlined />}>
        {statusLabel[value]}
      </Tag>
    );
  }
  if (value === "confirmed") {
    return (
      <Tag color="blue" icon={<ClockCircleOutlined />}>
        {statusLabel[value]}
      </Tag>
    );
  }
  if (value === "completed") {
    return (
      <Tag color="green" icon={<CheckCircleOutlined />}>
        {statusLabel[value]}
      </Tag>
    );
  }
  return (
    <Tag color={statusColor[value] || "default"}>
      {statusLabel[value] || value}
    </Tag>
  );
};

export const getBookingColumns = (
  handlers: BookingActionHandlers = {},
): ColumnsType<LocationRecord> => [
  {
    title: "Mã đặt phòng / Khách",
    key: "info",
    minWidth: 200,
    render: (_, record) => (
      <div>
        <Typography.Text strong ellipsis={{ tooltip: record.title }}>
          {record.title}
        </Typography.Text>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0 8px" }}>
          {record.subtitle ? (
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              {record.subtitle}
            </Typography.Text>
          ) : null}
          {record.date ? (
            <Typography.Text
              type="secondary"
              className="tabular-nums"
              style={{ fontSize: 12 }}
            >
              · {dayjs(record.date).format("DD/MM/YY")}
            </Typography.Text>
          ) : null}
        </div>
        {record.contact ? (
          <Typography.Text
            type="secondary"
            className="tabular-nums"
            style={{ fontSize: 12 }}
          >
            {record.contact}
          </Typography.Text>
        ) : null}
      </div>
    ),
  },
  {
    title: "Hình thức",
    dataIndex: "bookingType",
    key: "bookingType",
    width: 100,
    align: "center",
    render: (value?: string) => {
      if (value === "HOURLY") {
        return <Tag color="blue">Theo giờ</Tag>;
      }
      return <Tag color="purple">Theo đêm</Tag>;
    },
  },
  {
    title: "Nhận / Trả",
    key: "timeRange",
    width: 175,
    render: (_, record) => {
      if (!record.startTime || !record.endTime) {
        return record.date ? (
          <span className="tabular-nums">
            {dayjs(record.date).format("DD/MM/YYYY")}
          </span>
        ) : (
          "-"
        );
      }
      const start = dayjs(record.startTime);
      const end = dayjs(record.endTime);
      const sameDay = start.isSame(end, "day");
      return (
        <Typography.Text className="tabular-nums" style={{ fontSize: 12 }}>
          {sameDay
            ? `${start.format("DD/MM HH:mm")} - ${end.format("HH:mm")}`
            : `${start.format("DD/MM HH:mm")} → ${end.format("DD/MM HH:mm")}`}
        </Typography.Text>
      );
    },
  },
  {
    title: "Tổng tiền",
    dataIndex: "amount",
    key: "amount",
    width: 125,
    align: "right",
    render: (value?: number) =>
      value ? (
        <Typography.Text strong className="tabular-nums">
          {formatCurrency(value)}
        </Typography.Text>
      ) : (
        "-"
      ),
  },
  {
    title: "Trạng thái",
    dataIndex: "status",
    key: "status",
    width: 165,
    align: "center",
    render: (value: RecordStatus, { noShowState }) => (
      <Space orientation="vertical" size={2}>
        {renderStatusTag(value)}
        {noShowState ? (
          <Tag color={noShowStatus[noShowState].color}>
            {noShowStatus[noShowState].label}
          </Tag>
        ) : null}
      </Space>
    ),
  },
  {
    title: "Thao tác",
    key: "actions",
    width: 225,
    fixed: "right",
    align: "left",
    render: (_, record) => (
      <Space size={4}>
        {handlers.onView ? (
          <Tooltip title="Xem chi tiết">
            <Button
              type="text"
              size="small"
              icon={<EyeOutlined />}
              onClick={() => handlers.onView?.(record)}
            />
          </Tooltip>
        ) : null}
        {record.canReportNoShow && handlers.onReportNoShow ? (
          <Button
            danger
            size="small"
            icon={<UserDeleteOutlined />}
            disabled={handlers.isReading}
            onClick={() => handlers.onReportNoShow?.(record)}
          >
            Báo khách không đến
          </Button>
        ) : record.status === "confirmed" && handlers.onCheckIn ? (
          <Button
            type="primary"
            ghost
            size="small"
            icon={<LoginOutlined />}
            onClick={() => handlers.onCheckIn?.(record)}
          >
            Check-in
          </Button>
        ) : null}
        {record.status === "checked_in" && handlers.onCheckOut ? (
          <Button
            size="small"
            icon={<LogoutOutlined />}
            onClick={() => handlers.onCheckOut?.(record)}
          >
            Check-out
          </Button>
        ) : null}
      </Space>
    ),
  },
];
