import {
  EyeOutlined,
  PauseCircleOutlined,
  PlayCircleOutlined,
} from "@ant-design/icons";
import type { LocationRecord, RecordStatus } from "@shared/types";
import { formatCurrency, nightlyPriceOf, statusColor, statusLabel } from "@shared/utils";
import { Button, Image, Space, Tag, Tooltip, Typography } from "antd";
import type { ColumnsType } from "antd/es/table";
import dayjs from "dayjs";

export interface AdminLocationActionHandlers {
  onView?: (record: LocationRecord) => void;
  onToggleStatus?: (record: LocationRecord) => void;
  isUpdating?: (id: string) => boolean;
  /** The rows are being read again: an action may be in them already. */
  isReading?: boolean;
}

export const getAdminLocationColumns = (
  handlers: AdminLocationActionHandlers = {},
): ColumnsType<LocationRecord> => [
  {
    title: "Thông tin địa điểm",
    key: "info",
    minWidth: 260,
    render: (_, record) => (
      <div className="table-media-cell">
        {record.thumbnailUrl ? (
          <Image
            src={record.thumbnailUrl}
            alt={record.title}
            width={60}
            height={45}
            preview={false}
            className="table-media-cell__thumbnail"
          />
        ) : null}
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
    title: "Chủ địa điểm",
    dataIndex: "owner",
    key: "owner",
    width: 160,
    responsive: ["md"],
    render: (value: string) => (
      <Typography.Text ellipsis={{ tooltip: value }}>
        {value || "-"}
      </Typography.Text>
    ),
  },
  {
    title: "Giá thuê (Đêm / Giờ)",
    dataIndex: "amount",
    key: "price",
    width: 170,
    align: "right",
    responsive: ["lg"],
    render: (_, record) => {
      const nightly = nightlyPriceOf(record);
      const hourly = record.hourlyPrice;
      if (!nightly && !hourly) return "-";
      return (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "flex-end",
            gap: 2,
          }}
        >
          {nightly ? (
            <Typography.Text strong className="tabular-nums">
              {formatCurrency(nightly)} / đêm
            </Typography.Text>
          ) : null}
          {hourly ? (
            <Typography.Text
              type="secondary"
              className="tabular-nums"
              style={{ fontSize: 12 }}
            >
              {formatCurrency(hourly)} / giờ
            </Typography.Text>
          ) : null}
        </div>
      );
    },
  },
  {
    title: "Ngày tạo",
    dataIndex: "date",
    key: "createdAt",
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
    width: 130,
    align: "center",
    render: (value: RecordStatus) => (
      <Tag color={statusColor[value as keyof typeof statusColor] || "default"}>
        {statusLabel[value as keyof typeof statusLabel] || value}
      </Tag>
    ),
  },
  {
    title: "Thao tác",
    key: "actions",
    width: 120,
    fixed: "right",
    align: "left",
    render: (_, record) => {
      const isLoading = handlers.isUpdating?.(record.id) ?? false;
      const isActive = record.status === "active";

      return (
        <Space size={4}>
          {handlers.onView ? (
            <Tooltip title="Xem chi tiết">
              <Button
                type="text"
                size="small"
                icon={<EyeOutlined />}
                onClick={() => handlers.onView?.(record)}
                disabled={isLoading}
              />
            </Tooltip>
          ) : null}
          {handlers.onToggleStatus ? (
            <Tooltip
              title={
                record.status === "locked"
                  ? "Mở khóa địa điểm"
                  : "Khóa địa điểm"
              }
            >
              <Button
                type="text"
                size="small"
                disabled={handlers.isReading}
                aria-label={
                  record.status === "locked"
                    ? "Mở khóa địa điểm"
                    : "Khóa địa điểm"
                }
                icon={
                  isActive ? (
                    <PauseCircleOutlined style={{ color: "#fa8c16" }} />
                  ) : (
                    <PlayCircleOutlined style={{ color: "#52c41a" }} />
                  )
                }
                onClick={() => handlers.onToggleStatus?.(record)}
                loading={isLoading}
              />
            </Tooltip>
          ) : null}
        </Space>
      );
    },
  },
];

export const getLocationColumns = getAdminLocationColumns;
