import type { ColumnsType } from "antd/es/table";
import { Avatar, Button, Space, Tag, Tooltip, Typography } from "antd";
import {
  CheckCircleOutlined,
  ClockCircleOutlined,
  CloseCircleOutlined,
  EyeOutlined,
  StopOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";
import type { LocationRecord, RecordStatus } from "@shared/types";

export interface OwnerActionHandlers {
  onViewProfile?: (record: LocationRecord) => void;
  onStatusChange?: (record: LocationRecord, status: RecordStatus) => void;
  isUpdating?: (id: string) => boolean;
}

const getInitials = (name: string): string => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

const renderApprovalTag = (status: RecordStatus) => {
  if (status === "pending") {
    return (
      <Tag color="gold" icon={<ClockCircleOutlined />}>
        Chờ duyệt
      </Tag>
    );
  }
  if (status === "active") {
    return (
      <Tag color="green" icon={<CheckCircleOutlined />}>
        Đã duyệt
      </Tag>
    );
  }
  return (
    <Tag color="red" icon={<CloseCircleOutlined />}>
      Đã từ chối
    </Tag>
  );
};

export const getOwnerColumns = (
  handlers: OwnerActionHandlers = {},
): ColumnsType<LocationRecord> => [
  {
    title: "Chủ phòng",
    key: "info",
    minWidth: 240,
    render: (_, record) => (
      <div className="table-media-cell">
        <Avatar
          size={38}
          src={record.thumbnailUrl}
          className="admin-owners-page__avatar"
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
    title: "Số điện thoại",
    dataIndex: "owner",
    key: "owner",
    width: 145,
    responsive: ["md"],
    render: (value: string) => (
      <Typography.Text className="tabular-nums" ellipsis={{ tooltip: value }}>
        {value || "Chưa cập nhật"}
      </Typography.Text>
    ),
  },
  {
    title: "Ngày đăng ký",
    dataIndex: "date",
    key: "updatedAt",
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
    width: 135,
    align: "center",
    render: (value: RecordStatus) => renderApprovalTag(value),
  },
  {
    title: "Thao tác",
    key: "actions",
    width: 130,
    fixed: "right",
    align: "left",
    render: (_, record) => {
      const isLoading = handlers.isUpdating?.(record.id) ?? false;

      return (
        <Space size={4}>
          <Tooltip title="Xem hồ sơ">
            <Button
              type="text"
              size="small"
              icon={<EyeOutlined />}
              onClick={() => handlers.onViewProfile?.(record)}
              aria-label="Xem hồ sơ"
            />
          </Tooltip>
          {record.status === "pending" ? (
            <>
              <Tooltip title="Duyệt hồ sơ">
                <Button
                  type="text"
                  size="small"
                  icon={<CheckCircleOutlined />}
                  style={{ color: "var(--cms-success)" }}
                  loading={isLoading}
                  onClick={() => handlers.onStatusChange?.(record, "active")}
                  aria-label="Duyệt hồ sơ"
                />
              </Tooltip>
              <Tooltip title="Từ chối hồ sơ">
                <Button
                  type="text"
                  danger
                  size="small"
                  icon={<CloseCircleOutlined />}
                  disabled={isLoading}
                  onClick={() => handlers.onStatusChange?.(record, "rejected")}
                  aria-label="Từ chối hồ sơ"
                />
              </Tooltip>
            </>
          ) : record.status === "active" ? (
            <Tooltip title="Thu hồi quyền chủ phòng">
              <Button
                type="text"
                danger
                size="small"
                icon={<StopOutlined />}
                loading={isLoading}
                onClick={() => handlers.onStatusChange?.(record, "rejected")}
                aria-label="Thu hồi quyền chủ phòng"
              />
            </Tooltip>
          ) : (
            <Tooltip title="Duyệt lại hồ sơ">
              <Button
                type="text"
                size="small"
                icon={<CheckCircleOutlined />}
                style={{ color: "var(--cms-success)" }}
                loading={isLoading}
                onClick={() => handlers.onStatusChange?.(record, "active")}
                aria-label="Duyệt lại hồ sơ"
              />
            </Tooltip>
          )}
        </Space>
      );
    },
  },
];
