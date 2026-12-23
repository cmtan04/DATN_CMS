import type { ColumnsType } from "antd/es/table";
import { Avatar, Tag, Tooltip, Typography } from "antd";
import dayjs from "dayjs";
import type { LocationRecord } from "@shared/types";
import { formatCurrency, statusColor, statusLabel } from "@shared/utils";

const getInitials = (name: string): string => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

export const getCustomerColumns = (): ColumnsType<LocationRecord> => [
  {
    title: "Khách hàng",
    key: "info",
    minWidth: 240,
    render: (_, record) => (
      <div className="table-media-cell">
        <Avatar
          size={38}
          src={record.thumbnailUrl}
          className="table-media-cell__avatar--initials"
        >
          {getInitials(record.title)}
        </Avatar>
        <div className="table-media-cell__content">
          <Typography.Text
            className="table-media-cell__title"
            ellipsis={{ tooltip: record.title }}
          >
            {record.title}
          </Typography.Text>
          {record.subtitle ? (
            <Typography.Text
              className="table-media-cell__subtitle"
              ellipsis={{ tooltip: record.subtitle }}
            >
              {record.subtitle}
            </Typography.Text>
          ) : null}
        </div>
      </div>
    ),
  },
  {
    title: "Số điện thoại / Email",
    dataIndex: "owner",
    key: "contact",
    width: 200,
    render: (value: string) =>
      value ? (
        <Typography.Text className="tabular-nums">{value}</Typography.Text>
      ) : (
        <Tooltip title="Liên hệ của khách chỉ hiện khi đơn sắp tới giờ nhận phòng hoặc khách đang ở.">
          <Typography.Text type="secondary" tabIndex={0}>
            Chưa mở
          </Typography.Text>
        </Tooltip>
      ),
  },
  {
    title: "Giá trị đơn",
    dataIndex: "amount",
    key: "amount",
    width: 150,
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
    title: "Lần gần nhất",
    dataIndex: "date",
    key: "lastActivity",
    width: 135,
    align: "left",
    render: (value: string) => (
      <span className="tabular-nums">
        {value ? dayjs(value).format("DD/MM/YYYY") : "-"}
      </span>
    ),
  },
  {
    title: "Trạng thái",
    dataIndex: "status",
    key: "status",
    width: 130,
    align: "center",
    render: (value: keyof typeof statusColor) => (
      <Tag color={statusColor[value] || "default"}>
        {statusLabel[value] || value}
      </Tag>
    ),
  },
];
