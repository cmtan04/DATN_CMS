import type { ColumnsType } from "antd/es/table";
import { Avatar, Tag, Typography } from "antd";
import { UserOutlined } from "@ant-design/icons";
import dayjs from "dayjs";
import type { LocationRecord } from "@shared/types";
import { statusColor, statusLabel } from "@shared/utils";

export const getUserColumns = (): ColumnsType<LocationRecord> => [
  {
    title: "Người dùng",
    key: "info",
    minWidth: 240,
    render: (_, record) => (
      <div className="table-media-cell">
        <Avatar
          size={40}
          icon={<UserOutlined />}
          className="table-media-cell__avatar"
          style={{ backgroundColor: "var(--cms-accent)" }}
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
    title: "Email / SĐT",
    dataIndex: "owner",
    key: "contact",
    width: 200,
    render: (value: string) => (
      <Typography.Text>{value || "-"}</Typography.Text>
    ),
  },
  {
    title: "Ngày tham gia",
    dataIndex: "date",
    key: "joinDate",
    width: 160,
    align: "center",
    render: (value: string) =>
      value ? dayjs(value).format("DD/MM/YYYY") : "-",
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
];
