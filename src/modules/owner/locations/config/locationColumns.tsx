import type { ColumnsType } from "antd/es/table";
import {
  Button,
  Image,
  Space,
  Tag,
  Tooltip,
  Typography,
} from "antd";
import {
  DeleteOutlined,
  EditOutlined,
  EyeOutlined,
  PauseCircleOutlined,
  PlayCircleOutlined,
  UnlockOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";
import type { LocationRecord, RecordStatus } from "@shared/types";
import { formatCurrency, nightlyPriceOf, statusColor, statusLabel } from "@shared/utils";

export interface LocationActionHandlers {
  onView?: (record: LocationRecord) => void;
  onEdit?: (record: LocationRecord) => void;
  onToggleStatus?: (record: LocationRecord) => void;
  /** In place of the switch, which the API refuses while locked. */
  onRequestUnlock?: (record: LocationRecord) => void;
  onDelete?: (record: LocationRecord) => void;
  isUpdating?: (id: string) => boolean;
}

export const getLocationColumns = (
  handlers: LocationActionHandlers = {},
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
    title: "Phụ trách",
    dataIndex: "owner",
    key: "owner",
    width: 150,
    align: "left",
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
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 2 }}>
          {nightly ? (
            <Typography.Text strong className="tabular-nums">
              {formatCurrency(nightly)} / đêm
            </Typography.Text>
          ) : null}
          {hourly ? (
            <Typography.Text type="secondary" className="tabular-nums" style={{ fontSize: 12 }}>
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
      <Tag color={statusColor[value] || "default"}>
        {statusLabel[value] || value}
      </Tag>
    ),
  },
  {
    title: "Thao tác",
    key: "actions",
    width: 170,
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
          {handlers.onEdit ? (
            <Tooltip title="Chỉnh sửa">
              <Button
                type="text"
                size="small"
                icon={<EditOutlined />}
                onClick={() => handlers.onEdit?.(record)}
                disabled={isLoading}
              />
            </Tooltip>
          ) : null}
          {record.status === "locked" ? (
            <Tooltip title="Yêu cầu mở khóa">
              <Button
                type="text"
                size="small"
                aria-label="Yêu cầu mở khóa"
                icon={<UnlockOutlined style={{ color: "#52c41a" }} />}
                onClick={() => handlers.onRequestUnlock?.(record)}
              />
            </Tooltip>
          ) : handlers.onToggleStatus ? (
            <Tooltip
              title={
                isActive ? "Tạm ngưng hoạt động" : "Tiếp tục hoạt động"
              }
            >
              <Button
                type="text"
                size="small"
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
          {handlers.onDelete ? (
            <Tooltip title="Xóa địa điểm">
              <Button
                type="text"
                size="small"
                danger
                icon={<DeleteOutlined />}
                onClick={() => handlers.onDelete?.(record)}
                disabled={isLoading}
              />
            </Tooltip>
          ) : null}
        </Space>
      );
    },
  },
];
