import type { ColumnsType } from "antd/es/table";
import { Avatar, Tag, Typography } from "antd";
import { UserOutlined } from "@ant-design/icons";
import dayjs from "dayjs";
import type { LocationRecord } from "@shared/types";
import { formatCurrency, statusColor, statusLabel } from "@shared/utils";

export const getCustomerColumns = (): ColumnsType<LocationRecord> => [
  {
    title: "Khách hàng",
    key: "info",
    minWidth: 240,
    render: (_, record) => (
      <div className="table-media-cell">
        <Avatar
          icon={<UserOutlined />}
          className="table-media-cell__avatar"
          style={{ backgroundColor: "#1677ff" }}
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
    title: "Số điện thoại / Email",
    dataIndex: "owner",
    key: "contact",
    width: 200,
    render: (value: string) => (
      <Typography.Text>{value || "-"}</Typography.Text>
    ),
  },
  {
    title: "Tổng chi tiêu",
    dataIndex: "amount",
    key: "amount",
    width: 150,
    align: "right",
    render: (value?: number) =>
      value ? (
        <Typography.Text strong>{formatCurrency(value)}</Typography.Text>
      ) : (
        "-"
      ),
  },
  {
    title: "Lần gần nhất",
    dataIndex: "date",
    key: "lastActivity",
    width: 150,
    align: "center",
    render: (value: string) =>
      value ? dayjs(value).format("DD/MM/YYYY") : "-",
  },
  {
    title: "Trạng thái",
    dataIndex: "status",
    key: "status",
    width: 130,
    align: "center",
    render: (value: any) => (
      <Tag color={statusColor[value as keyof typeof statusColor] || "default"}>
        {statusLabel[value as keyof typeof statusLabel] || value}
      </Tag>
    ),
  },
];
