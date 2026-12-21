import type { ColumnsType } from "antd/es/table";
import { Button, Space, Tag, Tooltip, Typography } from "antd";
import { EyeOutlined } from "@ant-design/icons";
import dayjs from "dayjs";
import type { LocationRecord, RecordStatus } from "@shared/types";
import { formatCurrency, statusColor, statusLabel } from "@shared/utils";

export interface BookingActionHandlers {
  onView?: (record: LocationRecord) => void;
}

export const getAdminBookingColumns = (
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
    title: "Khách hàng / Chủ phòng",
    dataIndex: "owner",
    key: "owner",
    width: 180,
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
        <Typography.Text strong className="tabular-nums">
          {formatCurrency(value)}
        </Typography.Text>
      ) : (
        "-"
      ),
  },
  {
    title: "Ngày đặt",
    dataIndex: "date",
    key: "date",
    width: 155,
    align: "left",
    render: (value: string) => (
      <span className="tabular-nums">
        {value ? dayjs(value).format("DD/MM/YYYY HH:mm") : "-"}
      </span>
    ),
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
      </Space>
    ),
  },
];
