import type { ColumnsType } from "antd/es/table";
import { Avatar, Select, Tag, Typography } from "antd";
import { UserOutlined } from "@ant-design/icons";
import dayjs from "dayjs";
import type { LocationRecord, RecordStatus } from "@shared/types";
import { statusColor, statusLabel } from "@shared/utils";

export interface OwnerActionHandlers {
  onViewProfile?: (record: LocationRecord) => void;
  onStatusChange?: (recordId: string, status: RecordStatus) => void;
  isUpdating?: (id: string) => boolean;
  statusOptions?: RecordStatus[];
}

export const getOwnerColumns = (
  handlers: OwnerActionHandlers = {},
): ColumnsType<LocationRecord> => [
  {
    title: "Thông tin chủ nhà",
    key: "info",
    minWidth: 240,
    render: (_, record) => (
      <div className="table-media-cell">
        <Avatar
          size={42}
          src={record.thumbnailUrl}
          icon={<UserOutlined />}
          className="table-media-cell__avatar"
        />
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
    responsive: ["md"],
    render: (value: string) => (
      <Typography.Text ellipsis={{ tooltip: value }}>
        {value || "-"}
      </Typography.Text>
    ),
  },
  {
    title: "Ngày đăng ký",
    dataIndex: "date",
    key: "updatedAt",
    width: 160,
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
    width: 200,
    fixed: "right",
    align: "center",
    render: (_, record) => {
      const isLoading = handlers.isUpdating?.(record.id) ?? false;

      if (record.statusReadonly) {
        return (
          <Typography.Text type="secondary">
            Chưa hỗ trợ đổi trạng thái
          </Typography.Text>
        );
      }

      const options = (
        record.availableStatuses ??
        handlers.statusOptions ?? ["pending", "active", "rejected"]
      ).map((status) => ({
        value: status,
        label: statusLabel[status] || status,
      }));

      return (
        <Select
          value={record.status}
          options={options}
          onChange={(status) => handlers.onStatusChange?.(record.id, status)}
          disabled={isLoading}
          loading={isLoading}
          size="middle"
          style={{ width: "100%", maxWidth: 160 }}
        />
      );
    },
  },
];
