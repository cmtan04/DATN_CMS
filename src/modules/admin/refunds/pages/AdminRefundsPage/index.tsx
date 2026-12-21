import { useState } from "react";
import {
  App as AntdApp,
  Button,
  Card,
  Descriptions,
  Modal,
  Space,
  Table,
  Tag,
  Typography,
} from "antd";
import { CheckCircleOutlined, DollarOutlined, EyeOutlined } from "@ant-design/icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "@shared/components";
import { axiosClient } from "@shared/services";
import type { CmsMockRefund } from "@shared/services/mock/cmsMockAdapter";

const { Text } = Typography;

const statusMap: Record<CmsMockRefund["status"], { label: string; color: string }> = {
  PENDING: { label: "Chờ đối soát", color: "gold" },
  APPROVED: { label: "Đã duyệt", color: "blue" },
  COMPLETED: { label: "Đã giải ngân", color: "success" },
  REJECTED: { label: "Từ chối", color: "error" },
};

const formatVnd = (amount: number) =>
  new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(amount);

export function AdminRefundsPage() {
  const { message } = AntdApp.useApp();
  const queryClient = useQueryClient();
  const [selected, setSelected] = useState<CmsMockRefund | null>(null);

  const refundsQuery = useQuery({
    queryKey: ["admin", "refunds"],
    queryFn: async () => {
      const { data } = await axiosClient.get<{ data: CmsMockRefund[] }>("/admin/refunds");
      return Array.isArray(data?.data) ? data.data : [];
    },
  });

  const updateRefund = useMutation({
    mutationFn: async ({ id, status }: { id: number; status: CmsMockRefund["status"] }) =>
      axiosClient.patch(`/admin/refunds/${id}`, { status }),
    onSuccess: (_, variables) => {
      message.success(
        variables.status === "COMPLETED"
          ? "Đã xác nhận hoàn tất giải ngân hoàn tiền."
          : "Đã cập nhật trạng thái yêu cầu hoàn tiền.",
      );
      void queryClient.invalidateQueries({ queryKey: ["admin", "refunds"] });
      setSelected(null);
    },
  });

  return (
    <Space orientation="vertical" size={16} style={{ width: "100%" }}>
      <PageHeader
        title="Đối soát & xử lý hoàn tiền"
        description="Kiểm tra hồ sơ yêu cầu hoàn tiền, thông tin ngân hàng thụ hưởng và xác nhận giải ngân (UC-10.4)."
      />
      <Card>
        <Table
          rowKey="id"
          loading={refundsQuery.isLoading}
          dataSource={refundsQuery.data ?? []}
          columns={[
            {
              title: "Mã đơn",
              dataIndex: "bookingCode",
              key: "bookingCode",
              render: (code: string) => (
                <Text strong className="tabular-nums" style={{ color: "var(--cms-accent)" }}>
                  {code}
                </Text>
              ),
            },
            { title: "Khách hàng", dataIndex: "customerName", key: "customerName" },
            { title: "Địa điểm", dataIndex: "locationName", key: "locationName" },
            {
              title: "Số tiền hoàn",
              dataIndex: "amount",
              key: "amount",
              render: (val: number) => (
                <Text strong className="tabular-nums">
                  {formatVnd(val)}
                </Text>
              ),
            },
            {
              title: "Ngân hàng thụ hưởng",
              key: "bank",
              render: (_: unknown, r: CmsMockRefund) => (
                <div>
                  <div>{r.bankName}</div>
                  <Text type="secondary" className="tabular-nums" style={{ fontSize: 12 }}>
                    {r.bankAccountNumber}
                  </Text>
                </div>
              ),
            },
            {
              title: "Trạng thái",
              dataIndex: "status",
              key: "status",
              render: (status: CmsMockRefund["status"]) => {
                const cfg = statusMap[status] ?? statusMap.PENDING;
                return <Tag color={cfg.color}>{cfg.label}</Tag>;
              },
            },
            {
              title: "Thao tác",
              key: "actions",
              render: (_: unknown, r: CmsMockRefund) => (
                <Button
                  size="small"
                  icon={<EyeOutlined />}
                  onClick={() => setSelected(r)}
                >
                  Đối soát
                </Button>
              ),
            },
          ]}
        />
      </Card>

      <Modal
        open={Boolean(selected)}
        onCancel={() => setSelected(null)}
        title={
          <Space size={8}>
            <DollarOutlined style={{ color: "var(--cms-accent)" }} />
            <span>Đối soát yêu cầu hoàn tiền</span>
          </Space>
        }
        footer={
          selected
            ? [
                <Button key="close" onClick={() => setSelected(null)}>
                  Đóng
                </Button>,
                ...(selected.status === "PENDING"
                  ? [
                      <Button
                        key="reject"
                        danger
                        loading={updateRefund.isPending}
                        onClick={() =>
                          updateRefund.mutate({ id: selected.id, status: "REJECTED" })
                        }
                      >
                        Từ chối
                      </Button>,
                      <Button
                        key="complete"
                        type="primary"
                        icon={<CheckCircleOutlined />}
                        loading={updateRefund.isPending}
                        onClick={() =>
                          updateRefund.mutate({ id: selected.id, status: "COMPLETED" })
                        }
                      >
                        Xác nhận đã giải ngân
                      </Button>,
                    ]
                  : []),
              ]
            : null
        }
        centered
      >
        {selected && (
          <Descriptions column={1} bordered size="small" style={{ marginTop: 12 }}>
            <Descriptions.Item label="Mã đặt phòng">
              <Text strong className="tabular-nums">{selected.bookingCode}</Text>
            </Descriptions.Item>
            <Descriptions.Item label="Khách hàng">{selected.customerName}</Descriptions.Item>
            <Descriptions.Item label="Số tiền hoàn">
              <Text strong className="tabular-nums" style={{ color: "var(--cms-accent)" }}>
                {formatVnd(selected.amount)}
              </Text>
            </Descriptions.Item>
            <Descriptions.Item label="Ngân hàng">{selected.bankName}</Descriptions.Item>
            <Descriptions.Item label="Số tài khoản">
              <Text className="tabular-nums">{selected.bankAccountNumber}</Text>
            </Descriptions.Item>
            <Descriptions.Item label="Chủ tài khoản">{selected.bankAccountHolder}</Descriptions.Item>
            <Descriptions.Item label="Lý do">{selected.reason}</Descriptions.Item>
          </Descriptions>
        )}
      </Modal>
    </Space>
  );
}
