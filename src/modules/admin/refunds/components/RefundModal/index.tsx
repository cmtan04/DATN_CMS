import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Alert,
  App,
  Button,
  Checkbox,
  Descriptions,
  Form,
  Input,
  Modal,
  Space,
  Tag,
  Typography,
  type DescriptionsProps,
} from "antd";
import dayjs from "dayjs";
import { useState } from "react";
import { extractApiError, formatCurrency } from "@shared/utils";
import { refundsApi, refundsQueryKey, type RefundRow } from "../../api";
import { customerName, refundActions, refundStatus } from "../../status";

const { Text } = Typography;

interface RefundModalProps {
  refund: RefundRow;
  adminId?: number;
  /** An action failed and the refund could not be read again since. */
  stale?: boolean;
  onChange: (refund: RefundRow) => void;
  onClose: () => void;
  onError: () => void;
}

type Panel = "reject" | "bank" | "release";

const dateTime = (value: string | null) =>
  value ? dayjs(value).format("DD/MM/YYYY HH:mm") : "-";

const noteLabel = (status: RefundRow["status"]) => {
  if (status === "REJECTED") return "Lý do từ chối";
  if (status === "NEEDS_BANK_INFO") return "Lý do yêu cầu cập nhật";
  return "Ghi chú";
};

const reasonPanels = {
  reject: {
    label: "Lý do từ chối",
    placeholder: "Khách sẽ đọc được lý do này",
    submit: "Xác nhận từ chối",
    danger: true,
    done: "Đã từ chối yêu cầu hoàn tiền.",
    run: (id: number, reason: string) => refundsApi.reject(id, reason),
  },
  bank: {
    label: "Lý do cần cập nhật tài khoản",
    placeholder: "Ví dụ: Tên chủ tài khoản không khớp",
    submit: "Gửi yêu cầu",
    danger: false,
    done: "Đã yêu cầu khách cập nhật tài khoản.",
    run: (id: number, reason: string) =>
      refundsApi.requestBankUpdate(id, reason),
  },
} as const;

export function RefundModal({
  refund,
  adminId,
  stale = false,
  onChange,
  onClose,
  onError,
}: RefundModalProps) {
  const { message, modal } = App.useApp();
  const queryClient = useQueryClient();
  const [panel, setPanel] = useState<Panel | null>(null);
  const [panelForm] = Form.useForm<{ reason: string; confirmed: boolean }>();
  const [transferForm] = Form.useForm<{
    transferReference: string;
    adminNote?: string;
  }>();

  const actions = refundActions(refund);
  const settled = ["COMPLETED", "REJECTED", "CANCELLED"].includes(refund.status);
  const heldByOther = refund.status === "MANUAL" && refund.manualBy !== adminId;

  const refreshList = () =>
    void queryClient.invalidateQueries({ queryKey: refundsQueryKey });

  const mutation = useMutation({
    mutationFn: ({ run }: { run: () => Promise<unknown>; done: string }) =>
      run(),
    onSuccess: (_, { done }) => {
      message.success(done);
      onClose();
    },
    onError: (error: unknown) => {
      message.error(
        extractApiError(error, "Không thể cập nhật yêu cầu hoàn tiền."),
      );
      onError();
    },
    onSettled: refreshList,
  });

  const claim = useMutation({
    mutationFn: () => refundsApi.claim(refund.id),
    // The guest may have changed the account since the list was loaded, so
    // everything needed to pay comes from this answer.
    onSuccess: (claimed) =>
      onChange({
        ...refund,
        totalAmount: claimed.totalAmount,
        refundAmount: claimed.refundAmount,
        cancellationFee: claimed.cancellationFee,
        refundPercentage: claimed.refundPercentage,
        bankName: claimed.bankName,
        accountNumber: claimed.accountNumber,
        accountHolder: claimed.accountHolder,
        status: claimed.status,
        adminNote: claimed.adminNote ?? null,
        manualBy: claimed.manualBy,
        updatedAt: claimed.updatedAt,
      }),
    onError: (error: unknown) => {
      message.error(extractApiError(error, "Không thể nhận chuyển tay."));
      onError();
    },
    onSettled: refreshList,
  });

  const pending = mutation.isPending || claim.isPending;
  const locked = stale || pending;
  // Money may already have been sent for a refund this admin holds, so its
  // reference can always be recorded; the API refuses it if the hold is gone.
  const held = refund.status === "MANUAL" && !heldByOther;

  const openPanel = (next: Panel | null) => {
    panelForm.resetFields();
    setPanel(next);
  };

  const submitPanel = async () => {
    const values = await panelForm.validateFields().catch(() => null);
    if (!values || !panel) return;
    if (panel === "release") {
      mutation.mutate({
        run: () => refundsApi.release(refund.id),
        done: "Đã trả lại yêu cầu hoàn tiền.",
      });
      return;
    }
    const { run, done } = reasonPanels[panel];
    mutation.mutate({ run: () => run(refund.id, values.reason.trim()), done });
  };

  const confirmTransfer = async () => {
    const values = await transferForm.validateFields().catch(() => null);
    if (!values) return;
    const reference = values.transferReference.trim();

    modal.confirm({
      title: "Xác nhận đã chuyển tiền?",
      content: (
        <Descriptions
          column={1}
          size="small"
          className="tabular-nums"
          items={[
            {
              key: "amount",
              label: "Số tiền",
              children: <Text strong>{formatCurrency(refund.refundAmount)}</Text>,
            },
            {
              key: "account",
              label: "Tới",
              children: `${refund.bankName} · ${refund.accountNumber} · ${refund.accountHolder}`,
            },
            { key: "reference", label: "Mã giao dịch", children: reference },
          ]}
        />
      ),
      okText: "Đã chuyển đủ",
      cancelText: "Kiểm tra lại",
      centered: true,
      onOk: () =>
        mutation.mutate({
          run: () =>
            refundsApi.complete(
              refund.id,
              reference,
              values.adminNote?.trim() || undefined,
            ),
          done: "Đã ghi nhận hoàn tiền.",
        }),
    });
  };

  // Paying before holding the refund could pay it twice, so the account can
  // only be copied once it is held.
  const canCopy = held && !stale;
  const money = (value: number, copyable = false) => (
    <Text
      strong={copyable}
      className="tabular-nums"
      copyable={copyable ? { text: String(value) } : false}
    >
      {formatCurrency(value)}
    </Text>
  );

  const items: DescriptionsProps["items"] = [
    { key: "code", label: "Mã đặt phòng", children: refund.bookingCode ?? "-" },
    { key: "guest", label: "Khách hàng", children: customerName(refund) },
    { key: "location", label: "Địa điểm", children: refund.locationName ?? "-" },
    { key: "cancelled", label: "Hủy lúc", children: dateTime(refund.cancelledAt) },
    { key: "checkIn", label: "Giờ nhận phòng", children: dateTime(refund.checkInAt) },
    { key: "reason", label: "Lý do hủy", children: refund.reason || "-" },
    { key: "total", label: "Đã thanh toán", children: money(refund.totalAmount) },
    { key: "fee", label: "Phí hủy", children: money(refund.cancellationFee) },
    {
      key: "amount",
      label: `Số tiền hoàn (${refund.refundPercentage}%)`,
      children: money(refund.refundAmount, canCopy),
    },
    { key: "bank", label: "Ngân hàng", children: refund.bankName || "-" },
    {
      key: "account",
      label: "Số tài khoản",
      children: refund.accountNumber ? (
        <Text className="tabular-nums" copyable={canCopy}>
          {refund.accountNumber}
        </Text>
      ) : (
        "Khách chưa khai"
      ),
    },
    { key: "holder", label: "Chủ tài khoản", children: refund.accountHolder || "-" },
    ...(refund.transferReference
      ? [
          {
            key: "reference",
            label: "Mã giao dịch",
            children: refund.transferReference,
          },
        ]
      : []),
    ...(refund.adminNote
      ? [
          {
            key: "note",
            label: noteLabel(refund.status),
            children: refund.adminNote,
          },
        ]
      : []),
  ];

  const reasonPanel = panel === "reject" || panel === "bank" ? reasonPanels[panel] : null;
  const footer = panel ? (
    <Space wrap>
      <Button disabled={pending} onClick={() => openPanel(null)}>
        Quay lại
      </Button>
      <Button
        type="primary"
        danger={reasonPanel?.danger}
        disabled={stale}
        loading={pending}
        onClick={() => void submitPanel()}
      >
        {reasonPanel?.submit ?? "Xác nhận trả lại"}
      </Button>
    </Space>
  ) : (
    <Space wrap>
      {actions.reject && (
        <Button danger disabled={locked} onClick={() => openPanel("reject")}>
          Từ chối
        </Button>
      )}
      {actions.requestBankUpdate && (
        <Button disabled={locked} onClick={() => openPanel("bank")}>
          Yêu cầu cập nhật tài khoản
        </Button>
      )}
      {actions.cancelBankUpdate && (
        <Button
          type="primary"
          disabled={stale}
          loading={pending}
          onClick={() =>
            mutation.mutate({
              run: () => refundsApi.cancelBankUpdate(refund.id),
              done: "Đã rút yêu cầu cập nhật tài khoản.",
            })
          }
        >
          Rút yêu cầu cập nhật
        </Button>
      )}
      {actions.claim && (
        <Button
          type="primary"
          disabled={stale}
          loading={pending}
          onClick={() => claim.mutate()}
        >
          Nhận chuyển tay
        </Button>
      )}
      {actions.settle && (
        <>
          <Button disabled={locked} onClick={() => openPanel("release")}>
            Trả lại
          </Button>
          <Button
            type="primary"
            disabled={stale && !held}
            loading={pending}
            onClick={() => void confirmTransfer()}
          >
            Ghi nhận đã chuyển
          </Button>
        </>
      )}
      {!Object.values(actions).some(Boolean) && (
        <Button onClick={onClose}>Đóng</Button>
      )}
    </Space>
  );

  return (
    <Modal
      open
      centered
      width={600}
      closable={!pending}
      mask={{ closable: false }}
      // Esc must not throw away a bank reference already typed.
      keyboard={!pending && !actions.settle}
      onCancel={onClose}
      footer={footer}
      title={
        <Space>
          <span>Yêu cầu hoàn tiền</span>
          <Tag color={refundStatus[refund.status].color}>
            {refundStatus[refund.status].label}
          </Tag>
        </Space>
      }
    >
      <Space orientation="vertical" size={14} style={{ width: "100%", marginTop: 12 }}>
        {stale && (
          <Alert
            type="warning"
            showIcon
            title={
              held
                ? "Chưa xác nhận được trạng thái yêu cầu. Nếu chưa chuyển tiền, đừng chuyển: đóng cửa sổ và mở lại yêu cầu. Nếu đã chuyển, vẫn ghi nhận được mã giao dịch."
                : "Yêu cầu đã thay đổi. Đóng cửa sổ và mở lại yêu cầu để xem dữ liệu mới."
            }
          />
        )}
        {heldByOther && (
          <Alert
            type="warning"
            showIcon
            title="Quản trị viên khác đang giữ yêu cầu này. Không chuyển tiền: khách có thể nhận hai lần."
          />
        )}
        {refund.transferError && !settled && (
          <Alert
            type="error"
            showIcon
            title={`Lần chuyển gần nhất lỗi: ${refund.transferError}`}
          />
        )}
        {actions.claim && !panel && !stale && (
          <Alert
            type="info"
            showIcon
            title="Bấm “Nhận chuyển tay” trước khi chuyển tiền để không ai chuyển trùng."
          />
        )}

        <Descriptions column={1} bordered size="small" items={items} />

        {/* Stays mounted behind a panel so that what was typed is kept. */}
        {actions.settle && (
          <Form
            form={transferForm}
            layout="vertical"
            disabled={pending || (stale && !held)}
            style={panel ? { display: "none" } : undefined}
          >
            <Form.Item
              name="transferReference"
              label="Mã giao dịch ngân hàng"
              rules={[
                {
                  required: true,
                  whitespace: true,
                  message: "Vui lòng nhập mã giao dịch.",
                },
              ]}
            >
              <Input maxLength={100} autoComplete="off" />
            </Form.Item>
            <Form.Item name="adminNote" label="Ghi chú">
              <Input maxLength={500} />
            </Form.Item>
          </Form>
        )}

        {panel && (
          <Form form={panelForm} layout="vertical" disabled={locked}>
            {reasonPanel ? (
              <Form.Item
                name="reason"
                label={reasonPanel.label}
                rules={[
                  {
                    required: true,
                    whitespace: true,
                    message: "Vui lòng nhập lý do.",
                  },
                ]}
              >
                <Input.TextArea
                  rows={3}
                  maxLength={500}
                  showCount
                  placeholder={reasonPanel.placeholder}
                />
              </Form.Item>
            ) : (
              <Form.Item
                name="confirmed"
                valuePropName="checked"
                rules={[
                  {
                    validator: (_, checked: boolean) =>
                      checked
                        ? Promise.resolve()
                        : Promise.reject(
                            new Error("Cần xác nhận trước khi trả lại."),
                          ),
                  },
                ]}
              >
                <Checkbox>
                  {heldByOther
                    ? "Đã đối chiếu sao kê hoặc hỏi người đang giữ: chưa có tiền nào được chuyển"
                    : "Tôi chắc chắn chưa chuyển tiền"}
                </Checkbox>
              </Form.Item>
            )}
          </Form>
        )}
      </Space>
    </Modal>
  );
}
