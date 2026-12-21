import type { ColumnsType } from "antd/es/table";
import { Avatar, Button, Space, Tag, Tooltip, Typography } from "antd";
import { EyeOutlined, LockOutlined, UnlockOutlined } from "@ant-design/icons";
import dayjs from "dayjs";
import type { LocationRecord } from "@shared/types";
import { statusColor, statusLabel } from "@shared/utils";

export interface UserActionHandlers {
  onView?: (record: LocationRecord) => void;
  onToggleLock?: (record: LocationRecord) => void;
  isUpdating?: (id: string) => boolean;
}

const getInitials = (name: string): string => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

export const getUserColumns = (
  handlers: UserActionHandlers = {},
): ColumnsType<LocationRecord> => [
  {
    title: "Người dùng",
    key: "info",
    minWidth: 240,
    render: (_, record) => (
      <div className="table-media-cell">
        <Avatar
          size={38}
          src={record.thumbnailUrl}
          className="admin-users-page__avatar"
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
    title: "Email / SĐT",
    dataIndex: "owner",
    key: "contact",
    width: 200,
    render: (value: string) => (
      <Typography.Text className="tabular-nums">{value || "-"}</Typography.Text>
    ),
  },
  {
    title: "Ngày tham gia",
    dataIndex: "date",
    key: "joinDate",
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
    width: 140,
    align: "center",
    render: (value: keyof typeof statusColor) => (
      <Tag color={statusColor[value] || "default"}>
        {statusLabel[value] || value}
      </Tag>
    ),
  },
  {
    title: "Thao tác",
    key: "actions",
    width: 110,
    fixed: "right",
    align: "left",
    render: (_, record) => {
      const isLoading = handlers.isUpdating?.(record.id) ?? false;
      const isLocked = record.status === "locked";

      return (
        <Space size={4}>
          <Tooltip title="Xem thông tin">
            <Button
              type="text"
              size="small"
              icon={<EyeOutlined />}
              onClick={() => handlers.onView?.(record)}
              aria-label="Xem thông tin"
            />
          </Tooltip>
          <Tooltip
            title={
              record.statusReadonly
                ? "Không thể tự khóa tài khoản của chính mình"
                : isLocked
                  ? "Mở khóa tài khoản"
                  : "Khóa tài khoản"
            }
          >
            <Button
              type="text"
              size="small"
              danger={!isLocked}
              disabled={Boolean(record.statusReadonly)}
              icon={
                isLocked ? (
                  <UnlockOutlined style={{ color: "var(--cms-success)" }} />
                ) : (
                  <LockOutlined />
                )
              }
              loading={isLoading}
              onClick={() => handlers.onToggleLock?.(record)}
              aria-label={isLocked ? "Mở khóa tài khoản" : "Khóa tài khoản"}
            />
          </Tooltip>
        </Space>
      );
    },
  },
];
