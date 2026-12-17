import type { ColumnsType } from "antd/es/table";
import { Button, Space, Tag, Tooltip, Typography } from "antd";
import { EyeOutlined } from "@ant-design/icons";
import dayjs from "dayjs";
import type { LocationRecord, RecordStatus } from "@shared/types";
import { formatCurrency, statusColor, statusLabel } from "@shared/utils";

export interface BookingActionHandlers {
  onView?: (record: LocationRecord) => void;
}

export const getBookingColumns = (
  handlers: BookingActionHandlers = {},
): ColumnsType<LocationRecord> => [
  {
    title: "Mã đặt phòng / Khách",
    key: "info",
    minWidth: 220,
    render: (_, record) => (
      <div>
        <Typography.Text strong ellipsis={{ tooltip: record.title }}>
          {record.title}
        </Typography.Text>
        {record.subtitle ? (
          <div>
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              {record.subtitle}
            </Typography.Text>
          </div>
        ) : null}
      </div>
    ),
  },
  {
    title: "Hình thức",
    dataIndex: "bookingType",
    key: "bookingType",
    width: 120,
    align: "center",
    render: (value?: string) => {
      if (value === "HOURLY") {
        return <Tag color="blue">Theo giờ</Tag>;
      }
      return <Tag color="purple">Theo đêm</Tag>;
    },
  },
  {
    title: "Khung giờ nhận / trả",
    key: "timeRange",
    width: 210,
    render: (_, record) => {
      if (!record.startTime || !record.endTime) {
        return record.date ? dayjs(record.date).format("DD/MM/YYYY") : "-";
      }
      const start = dayjs(record.startTime);
      const end = dayjs(record.endTime);
      const sameDay = start.isSame(end, "day");
      return (
        <Typography.Text style={{ fontSize: 12 }}>
          {sameDay
            ? `${start.format("DD/MM/YYYY HH:mm")} - ${end.format("HH:mm")}`
            : `${start.format("DD/MM HH:mm")} → ${end.format("DD/MM HH:mm")}`}
        </Typography.Text>
      );
    },
  },
  {
    title: "Khách hàng",
    dataIndex: "owner",
    key: "customer",
    width: 160,
    render: (value: string) => (
      <Typography.Text>{value || "-"}</Typography.Text>
    ),
  },
  {
    title: "Tổng tiền",
    dataIndex: "amount",
    key: "amount",
    width: 140,
    align: "right",
    render: (value?: number) =>
      value ? (
        <Typography.Text strong>{formatCurrency(value)}</Typography.Text>
      ) : (
        "-"
      ),
  },
  {
    title: "Ngày đặt",
    dataIndex: "date",
    key: "date",
    width: 150,
    align: "center",
    render: (value: string) =>
      value ? dayjs(value).format("DD/MM/YYYY HH:mm") : "-",
  },
  {
    title: "Trạng thái",
    dataIndex: "status",
    key: "status",
    width: 140,
    align: "center",
    render: (value: RecordStatus) => (
      <Tag color={statusColor[value] || "default"}>
        {statusLabel[value] || value}
      </Tag>
    ),
  },
  {
    title: "Thao tác",
    key: "actions",
    width: 100,
    fixed: "right",
    align: "center",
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
      </Space>
    ),
  },
];
