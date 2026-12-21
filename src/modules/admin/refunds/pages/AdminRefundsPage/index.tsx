import { useMemo, useState } from "react";
import {
  Alert,
  App as AntdApp,
  Button,
  Card,
  Descriptions,
  Form,
  Input,
  Modal,
  Select,
  Skeleton,
  Space,
  Table,
  Tag,
  Typography,
} from "antd";
import {
  CheckCircleOutlined,
  ClockCircleOutlined,
  DollarOutlined,
  EyeOutlined,
} from "@ant-design/icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import dayjs from "dayjs";
import { PageHeader } from "@shared/components";
import { axiosClient } from "@shared/services";
import { isMockModeEnabled } from "@shared/services/mock/mockConfig";

interface AdminRefundItem {
  id: number;
  bookingCode: string;
  customerName: string;
  locationName: string;
  amount: number;
  depositAmount: number;
  cancellationFee: number;
  refundPercent: number;
  bankName: string;
  bankAccountNumber: string;
  bankAccountHolder: string;
  reason: string;
  status: "PENDING" | "APPROVED" | "COMPLETED" | "REJECTED";
  rejectReason?: string | null;
  cancelledAt?: string;
  checkInAt?: string;
  createdAt: string;
}

interface RawRefundApiRow {
  id: number;
  bookingCode?: string;
  customerName?: string;
  userFullName?: string;
  userEmail?: string;
  locationName?: string;
  amount?: number;
  refundAmount?: number;
  depositAmount?: number;
  totalAmount?: number;
  cancellationFee?: number;
  refundPercent?: number;
  refundPercentage?: number;
  bankName?: string;
  bankAccountNumber?: string;
  accountNumber?: string;
  bankAccountHolder?: string;
  accountHolder?: string;
  reason?: string;
  status?: string;
  rejectReason?: string | null;
  cancelledAt?: string;
  checkInAt?: string;
  createdAt?: string;
}

const normalizeRefundRow = (r: RawRefundApiRow): AdminRefundItem => {
  const refundAmount = Number(r.refundAmount ?? r.amount ?? 0);
  const depositAmount = Number(r.totalAmount ?? r.depositAmount ?? refundAmount);
  const cancellationFee = Number(
    r.cancellationFee ?? Math.max(0, depositAmount - refundAmount),
  );
  const statusUpper = String(r.status || "PENDING").toUpperCase();
  const normalizedStatus: AdminRefundItem["status"] =
    statusUpper === "COMPLETED" ||
    statusUpper === "REJECTED" ||
    statusUpper === "APPROVED"
      ? statusUpper
      : "PENDING";

  return {
    id: Number(r.id),
    bookingCode: r.bookingCode || `#${r.id}`,
    customerName: r.customerName || r.userFullName || r.userEmail || "Khách hàng",
    locationName: r.locationName || "-",
    amount: refundAmount,
    depositAmount,
    cancellationFee,
    refundPercent: Number(r.refundPercentage ?? r.refundPercent ?? 0),
    bankName: r.bankName || "-",
    bankAccountNumber: r.accountNumber || r.bankAccountNumber || "-",
    bankAccountHolder: r.accountHolder || r.bankAccountHolder || "-",
    reason: r.reason || "-",
    status: normalizedStatus,
    rejectReason: r.rejectReason ?? null,
    cancelledAt: r.cancelledAt,
    checkInAt: r.checkInAt,
    createdAt: r.createdAt || new Date().toISOString(),
  };
};

const extractApiError = (error: unknown, fallback: string): string => {
  const msg = (
    error as { response?: { data?: { message?: string | string[] } } }
  )?.response?.data?.message;
  if (Array.isArray(msg) && msg.length > 0) return msg.join(", ");
  if (typeof msg === "string" && msg.trim()) return msg;
  if (error instanceof Error && error.message) return error.message;
  return fallback;
};

const { Text } = Typography;

const statusMap: Record<
  AdminRefundItem["status"],
  { label: string; color: string }
> = {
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

const getPercentColor = (percent: number) => {
  if (percent >= 100) return "green";
  if (percent >= 50) return "gold";
  return "red";
};

const formatCancelLeadTime = (
  cancelledAt?: string,
  checkInAt?: string,
): { label: string; color: string; policyPercent: number } | null => {
  if (!cancelledAt) return null;
  const cancelled = dayjs(cancelledAt);
  if (!cancelled.isValid()) return null;

  if (!checkInAt) {
    return {
      label: `Hủy lúc ${cancelled.format("DD/MM/YYYY HH:mm")}`,
      color: "default",
      policyPercent: 0,
    };
  }

  const checkIn = dayjs(checkInAt);
  if (!checkIn.isValid()) return null;

  const diffMinutes = checkIn.diff(cancelled, "minute");
  const absMinutes = Math.abs(diffMinutes);
  const totalHours = Math.floor(absMinutes / 60);
  const minutes = absMinutes % 60;

  const parts: string[] = [];
  if (totalHours > 0) parts.push(`${totalHours} giờ`);
  if (minutes > 0) parts.push(`${minutes} phút`);
  const durationText = parts.join(" ") || "0 phút";

  if (diffMinutes >= 0) {
    const policyPercent =
      diffMinutes >= 72 * 60 ? 100 : diffMinutes >= 24 * 60 ? 50 : 0;
    return {
      label: `Trước giờ nhận phòng ${durationText}`,
      color: getPercentColor(policyPercent),
      policyPercent,
    };
  }

  return {
    label: `Sau giờ nhận phòng ${durationText}`,
    color: "red",
    policyPercent: 0,
  };
};

type RefundSortKey = "newest" | "amount_desc" | "amount_asc";

export function AdminRefundsPage() {
  const { message } = AntdApp.useApp();
  const queryClient = useQueryClient();
  const [selectedRefundId, setSelectedRefundId] = useState<number | null>(null);
  const [rejectMode, setRejectMode] = useState(false);
  const [rejectForm] = Form.useForm<{ rejectReason: string }>();

  const [keyword, setKeyword] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [bankFilter, setBankFilter] = useState<string>("ALL");
  const [sortKey, setSortKey] = useState<RefundSortKey>("newest");

  const refundsQuery = useQuery({
    queryKey: ["admin", "refunds"],
    queryFn: async () => {
      const { data } = await axiosClient.get<{ data: RawRefundApiRow[] }>(
        "/admin/refunds",
      );
      const rows = Array.isArray(data?.data) ? data.data : [];
      return rows.map(normalizeRefundRow);
    },
  });

  const refundDetailQuery = useQuery({
    queryKey: ["admin", "refunds", "detail", selectedRefundId],
    queryFn: async () => {
      const { data } = await axiosClient.get<RawRefundApiRow>(
        `/admin/refunds/${selectedRefundId}`,
      );
      return normalizeRefundRow(data);
    },
    enabled: Boolean(selectedRefundId) && isMockModeEnabled(),
  });

  const closeModal = () => {
    setSelectedRefundId(null);
    setRejectMode(false);
    rejectForm.resetFields();
  };

  const updateRefund = useMutation({
    mutationFn: async ({
      id,
      status,
      rejectReason,
    }: {
      id: number;
      status: AdminRefundItem["status"];
      rejectReason?: string;
    }) =>
      axiosClient.patch(`/admin/refunds/${id}`, {
        status,
        ...(rejectReason ? { adminNote: rejectReason } : {}),
      }),
    onSuccess: (_, variables) => {
      message.success(
        variables.status === "COMPLETED"
          ? "Đã xác nhận hoàn tất giải ngân hoàn tiền."
          : variables.status === "REJECTED"
            ? "Đã từ chối yêu cầu hoàn tiền."
            : "Đã cập nhật trạng thái yêu cầu hoàn tiền.",
      );
      void queryClient.invalidateQueries({ queryKey: ["admin", "refunds"] });
      closeModal();
    },
    onError: (error: unknown) => {
      message.error(
        extractApiError(error, "Không thể cập nhật trạng thái hoàn tiền."),
      );
    },
  });

  const bankOptions = useMemo(() => {
    const unique = Array.from(
      new Set((refundsQuery.data ?? []).map((r) => r.bankName).filter(Boolean)),
    );
    return [
      { value: "ALL", label: "Tất cả ngân hàng" },
      ...unique.map((bank) => ({ value: bank, label: bank })),
    ];
  }, [refundsQuery.data]);

  const filteredRefunds = useMemo(() => {
    const normalized = keyword.trim().toLowerCase();
    const list = (refundsQuery.data ?? []).filter((r) => {
      if (statusFilter !== "ALL" && r.status !== statusFilter) {
        return false;
      }
      if (bankFilter !== "ALL" && r.bankName !== bankFilter) {
        return false;
      }
      if (normalized) {
        const hay =
          `${r.bookingCode} ${r.customerName} ${r.locationName} ${r.bankAccountNumber}`.toLowerCase();
        if (!hay.includes(normalized)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortKey === "amount_desc") return b.amount - a.amount;
      if (sortKey === "amount_asc") return a.amount - b.amount;
      return (
        dayjs(b.cancelledAt || b.createdAt).valueOf() -
        dayjs(a.cancelledAt || a.createdAt).valueOf()
      );
    });
  }, [refundsQuery.data, keyword, statusFilter, bankFilter, sortKey]);

  const selected = isMockModeEnabled()
    ? (refundDetailQuery.data ?? null)
    : ((refundsQuery.data ?? []).find((r) => r.id === selectedRefundId) ?? null);

  const handleConfirmReject = async () => {
    if (!selected) return;
    const values = await rejectForm.validateFields();
    updateRefund.mutate({
      id: selected.id,
      status: "REJECTED",
      rejectReason: values.rejectReason.trim(),
    });
  };

  const selectedLeadTime = selected
    ? formatCancelLeadTime(
        selected.cancelledAt || selected.createdAt,
        selected.checkInAt,
      )
    : null;
  const selectedPercent =
    selected?.refundPercent ?? selectedLeadTime?.policyPercent ?? 0;

  return (
    <Space orientation="vertical" size={16} style={{ width: "100%" }}>
      <PageHeader
        title="Đối soát & xử lý hoàn tiền"
        description="Kiểm tra hồ sơ yêu cầu hoàn tiền, thông tin ngân hàng thụ hưởng và xác nhận giải ngân."
        extra={
          <Space wrap size={8}>
            <Tag color="green" className="tabular-nums" style={{ margin: 0, padding: "4px 10px", fontSize: 12.5 }}>
              ≥ 72h · Hoàn 100%
            </Tag>
            <Tag color="gold" className="tabular-nums" style={{ margin: 0, padding: "4px 10px", fontSize: 12.5 }}>
              24–72h · Hoàn 50%
            </Tag>
            <Tag color="red" className="tabular-nums" style={{ margin: 0, padding: "4px 10px", fontSize: 12.5 }}>
              &lt; 24h · Hoàn 0%
            </Tag>
          </Space>
        }
      />
      <Card>
        <div
          style={{
            borderBottom: "1px solid var(--cms-border)",
            display: "flex",
            flexWrap: "wrap",
            gap: 10,
            justifyContent: "space-between",
            marginBottom: 16,
            paddingBottom: 16,
          }}
        >
          <Space wrap size={10}>
            <Input.Search
              allowClear
              placeholder="Tìm mã đơn, khách hàng, địa điểm..."
              style={{ width: 280, maxWidth: "100%" }}
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
            />
            <Select
              value={statusFilter}
              onChange={setStatusFilter}
              style={{ width: 170 }}
              options={[
                { value: "ALL", label: "Tất cả trạng thái" },
                { value: "PENDING", label: "Chờ đối soát" },
                { value: "APPROVED", label: "Đã duyệt" },
                { value: "COMPLETED", label: "Đã giải ngân" },
                { value: "REJECTED", label: "Từ chối" },
              ]}
            />
            <Select
              value={bankFilter}
              onChange={setBankFilter}
              style={{ width: 170 }}
              options={bankOptions}
            />
          </Space>

          <Select<RefundSortKey>
            value={sortKey}
            onChange={setSortKey}
            style={{ width: 185 }}
            options={[
              { value: "newest", label: "Thời gian hủy: Mới nhất" },
              { value: "amount_desc", label: "Số tiền: Cao nhất" },
              { value: "amount_asc", label: "Số tiền: Thấp nhất" },
            ]}
          />
        </div>

        <Table
          rowKey="id"
          className="app-data-table"
          scroll={{ x: "max-content" }}
          loading={refundsQuery.isLoading}
          dataSource={filteredRefunds}
          columns={[
            {
              title: "Mã đơn",
              dataIndex: "bookingCode",
              key: "bookingCode",
              width: 160,
              render: (code: string) => (
                <Text
                  strong
                  className="tabular-nums"
                  style={{ color: "var(--cms-accent)", whiteSpace: "nowrap" }}
                >
                  {code}
                </Text>
              ),
            },
            {
              title: "Khách hàng",
              dataIndex: "customerName",
              key: "customerName",
              width: 145,
              ellipsis: true,
            },
            {
              title: "Địa điểm",
              dataIndex: "locationName",
              key: "locationName",
              ellipsis: true,
            },
            {
              title: "Số tiền hoàn",
              dataIndex: "amount",
              key: "amount",
              width: 170,
              align: "right",
              render: (val: number, r: AdminRefundItem) => {
                const lead = formatCancelLeadTime(
                  r.cancelledAt || r.createdAt,
                  r.checkInAt,
                );
                const percent = r.refundPercent ?? lead?.policyPercent ?? 0;
                return (
                  <Space size={6} style={{ whiteSpace: "nowrap" }}>
                    <Text strong className="tabular-nums">
                      {formatVnd(val)}
                    </Text>
                    <Tag
                      color={getPercentColor(percent)}
                      className="tabular-nums"
                      style={{
                        margin: 0,
                        fontSize: 11.5,
                        minWidth: 46,
                        textAlign: "center",
                      }}
                    >
                      {percent}%
                    </Tag>
                  </Space>
                );
              },
            },
            {
              title: "Ngân hàng thụ hưởng",
              key: "bank",
              width: 160,
              render: (_: unknown, r: AdminRefundItem) => (
                <div>
                  <div>{r.bankName}</div>
                  <Text
                    type="secondary"
                    className="tabular-nums"
                    style={{ fontSize: 12 }}
                  >
                    {r.bankAccountNumber}
                  </Text>
                </div>
              ),
            },
            {
              title: "Trạng thái",
              dataIndex: "status",
              key: "status",
              width: 120,
              align: "center",
              render: (status: AdminRefundItem["status"]) => {
                const cfg = statusMap[status] ?? statusMap.PENDING;
                return <Tag color={cfg.color}>{cfg.label}</Tag>;
              },
            },
            {
              title: "Thao tác",
              key: "actions",
              width: 110,
              align: "left",
              render: (_: unknown, r: AdminRefundItem) => (
                <Button
                  size="small"
                  icon={<EyeOutlined />}
                  onClick={() => {
                    setRejectMode(false);
                    rejectForm.resetFields();
                    setSelectedRefundId(r.id);
                  }}
                >
                  Đối soát
                </Button>
              ),
            },
          ]}
        />
      </Card>

      <Modal
        open={Boolean(selectedRefundId)}
        onCancel={closeModal}
        width={560}
        destroyOnHidden
        title={
          <Space size={8}>
            <DollarOutlined style={{ color: "var(--cms-accent)" }} />
            <span>Đối soát yêu cầu hoàn tiền</span>
          </Space>
        }
        footer={
          selected
            ? rejectMode
              ? [
                  <Button
                    key="cancel-reject"
                    disabled={updateRefund.isPending}
                    onClick={() => {
                      setRejectMode(false);
                      rejectForm.resetFields();
                    }}
                  >
                    Hủy bỏ
                  </Button>,
                  <Button
                    key="confirm-reject"
                    danger
                    type="primary"
                    loading={updateRefund.isPending}
                    onClick={() => void handleConfirmReject()}
                  >
                    Xác nhận từ chối
                  </Button>,
                ]
              : [
                  <Button key="close" onClick={closeModal}>
                    Đóng
                  </Button>,
                  ...(selected.status === "PENDING"
                    ? [
                        <Button
                          key="reject"
                          danger
                          loading={updateRefund.isPending}
                          onClick={() => setRejectMode(true)}
                        >
                          Từ chối
                        </Button>,
                        <Button
                          key="complete"
                          type="primary"
                          icon={<CheckCircleOutlined />}
                          loading={updateRefund.isPending}
                          onClick={() =>
                            updateRefund.mutate({
                              id: selected.id,
                              status: "COMPLETED",
                            })
                          }
                        >
                          Xác nhận đã giải ngân
                        </Button>,
                      ]
                    : []),
                ]
            : [
                <Button key="close" onClick={closeModal}>
                  Đóng
                </Button>,
              ]
        }
        centered
      >
        {isMockModeEnabled() && refundDetailQuery.isLoading ? (
          <Skeleton active paragraph={{ rows: 6 }} style={{ marginTop: 12 }} />
        ) : !selected ? (
          <Alert
            type="error"
            showIcon
            title="Không thể tải thông tin chi tiết hồ sơ hoàn tiền."
            style={{ marginTop: 12 }}
          />
        ) : (
          <Space
            orientation="vertical"
            size={14}
            style={{ width: "100%", marginTop: 12 }}
          >
            <Descriptions column={1} bordered size="small">
              <Descriptions.Item label="Mã đặt phòng">
                <Text strong className="tabular-nums">
                  {selected.bookingCode}
                </Text>
              </Descriptions.Item>
              <Descriptions.Item label="Khách hàng">
                {selected.customerName}
              </Descriptions.Item>
              <Descriptions.Item label="Thời gian hủy">
                <span className="tabular-nums">
                  {dayjs(selected.cancelledAt || selected.createdAt).format(
                    "DD/MM/YYYY HH:mm",
                  )}
                </span>
              </Descriptions.Item>
              <Descriptions.Item label="Thời gian nhận phòng">
                <span className="tabular-nums">
                  {selected.checkInAt
                    ? dayjs(selected.checkInAt).format("DD/MM/YYYY HH:mm")
                    : "-"}
                </span>
              </Descriptions.Item>
              <Descriptions.Item label="Chênh lệch (Hủy → Nhận phòng)">
                {selectedLeadTime ? (
                  <Tag
                    color={selectedLeadTime.color}
                    icon={<ClockCircleOutlined />}
                  >
                    {selectedLeadTime.label}
                  </Tag>
                ) : (
                  "-"
                )}
              </Descriptions.Item>
              <Descriptions.Item label="Tỷ lệ hoàn áp dụng">
                <Tag
                  color={getPercentColor(selectedPercent)}
                  className="tabular-nums"
                >
                  {selectedPercent}%
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="Số tiền cọc">
                <Text className="tabular-nums">
                  {formatVnd(selected.depositAmount ?? selected.amount)}
                </Text>
              </Descriptions.Item>
              <Descriptions.Item label="Phí hủy">
                <Text className="tabular-nums">
                  {formatVnd(selected.cancellationFee)}
                </Text>
              </Descriptions.Item>
              <Descriptions.Item label="Số tiền hoàn">
                <Text
                  strong
                  className="tabular-nums"
                  style={{ color: "var(--cms-accent)" }}
                >
                  {formatVnd(selected.amount)}
                </Text>
              </Descriptions.Item>
              <Descriptions.Item label="Ngân hàng">
                {selected.bankName}
              </Descriptions.Item>
              <Descriptions.Item label="Số tài khoản">
                <Text className="tabular-nums">
                  {selected.bankAccountNumber}
                </Text>
              </Descriptions.Item>
              <Descriptions.Item label="Chủ tài khoản">
                {selected.bankAccountHolder}
              </Descriptions.Item>
              <Descriptions.Item label="Lý do hủy">
                {selected.reason}
              </Descriptions.Item>
              {selected.status === "REJECTED" && selected.rejectReason ? (
                <Descriptions.Item label="Lý do từ chối">
                  <Text type="danger">{selected.rejectReason}</Text>
                </Descriptions.Item>
              ) : null}
            </Descriptions>

            {rejectMode ? (
              <Form form={rejectForm} layout="vertical">
                <Form.Item
                  name="rejectReason"
                  label="Lý do từ chối hoàn tiền"
                  rules={[
                    {
                      required: true,
                      whitespace: true,
                      message: "Vui lòng nhập lý do từ chối hoàn tiền.",
                    },
                  ]}
                >
                  <Input.TextArea
                    rows={3}
                    maxLength={500}
                    showCount
                    placeholder="Ví dụ: Khách hủy sát giờ nhận phòng, không đủ điều kiện hoàn cọc theo chính sách..."
                  />
                </Form.Item>
              </Form>
            ) : null}
          </Space>
        )}
      </Modal>
    </Space>
  );
}
