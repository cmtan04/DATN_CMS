import {
  Alert,
  App,
  Button,
  Checkbox,
  Descriptions,
  Form,
  Input,
  Modal,
  Select,
  Space,
  Tag,
  Typography,
  type DescriptionsProps,
} from "antd";
import dayjs from "dayjs";
import { useState } from "react";
import type { Unconfirmed } from "@shared/hooks";
import { useBanks } from "@shared/services";
import { formatCurrency } from "@shared/utils";
import {
  channelProblem,
  claimChecked,
  transfersApi,
  useChannelBalance,
  useTransfers,
} from "../../../transfers/api";
import { APPROVED, approvalConfirm, UNKNOWN_NOTICE } from "../../../transfers/approval";
import { TransferHistory } from "../../../transfers/components/TransferHistory";
import { useMoneyBusy, useMoneyMutation } from "../../../transfers/useMoneyMutation";
import { refundsApi, type RefundRow } from "../../api";
import { customerName, refundActions, refundStatus } from "../../status";

const { Text } = Typography;

interface RefundModalProps {
  refund: RefundRow;
  adminId?: number;
  /** An action failed and the refund could not be read again since. */
  stale?: boolean;
  unconfirmed: Unconfirmed;
  onChange: (refund: RefundRow) => void;
  onClose: () => void;
}

type Panel = "reject" | "bank" | "release" | "claim";

const dateTime = (value: string | null) =>
  value ? dayjs(value).format("DD/MM/YYYY HH:mm") : "-";

const noteLabel = (status: RefundRow["status"]) => {
  if (status === "REJECTED") return "Lý do từ chối";
  if (status === "NEEDS_BANK_INFO") return "Lý do yêu cầu cập nhật";
  return "Ghi chú";
};

/** Joined into a note emailed to the guest: a full number must not get there. */
const paidToFields = [
  {
    name: "bank",
    label: "Ngân hàng đã chuyển tới",
    pattern: /^\D+$/,
    message: "Vui lòng ghi tên ngân hàng, không kèm số.",
  },
  {
    name: "digits",
    label: "4 số cuối tài khoản",
    pattern: /^\d{4}$/,
    message: "Chỉ ghi đúng 4 số cuối.",
  },
  {
    name: "holder",
    label: "Chủ tài khoản",
    pattern: /^\D+$/,
    message: "Vui lòng ghi tên chủ tài khoản, không kèm số.",
  },
] as const;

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
  unconfirmed,
  onChange,
  onClose,
}: RefundModalProps) {
  const { message, modal } = App.useApp();
  const [panel, setPanel] = useState<Panel | null>(null);
  /** Failed attempts the claim panel asks about. */
  const [toCheck, setToCheck] = useState<string[]>([]);
  const [panelForm] = Form.useForm<{ reason: string; confirmed: boolean }>();
  const [transferForm] = Form.useForm<{
    transferReference: string;
    adminNote?: string;
    paidTo?: Record<"bank" | "digits" | "holder", string>;
  }>();

  const actions = refundActions(refund);
  const waiting = refund.status === "PENDING" || refund.status === "FAILED";
  const noAccount = !refund.accountNumber;
  const settled = ["COMPLETED", "REJECTED", "CANCELLED"].includes(refund.status);
  const heldByOther = refund.status === "MANUAL" && refund.manualBy !== adminId;

  const channel = useChannelBalance();
  const noChannel = channelProblem(channel);
  const banks = useBanks();
  const [chosenBank, setChosenBank] = useState<string>();
  const [bankRefused, setBankRefused] = useState(false);
  const transfers = useTransfers(
    "refunds",
    refund.id,
    refund.status,
    refund.status === "PROCESSING",
  );
  // The refund left the filtered list with its result: only the history shows it.
  const finished =
    refund.status === "PROCESSING" &&
    ["SUCCEEDED", "FAILED"].includes(transfers.data?.[0]?.status ?? "");

  const busy = useMoneyBusy();
  const onFailed = (error: unknown) => unconfirmed.report(error, []);
  const onPaymentFailed = (error: unknown) =>
    unconfirmed.report(error, [refund.id]);
  const finish = () => {
    unconfirmed.changed();
    onClose();
  };

  const mutation = useMoneyMutation({
    mutationFn: ({ run }: { run: () => Promise<unknown>; done: string }) =>
      run(),
    fallback: "Không thể cập nhật yêu cầu hoàn tiền.",
    onDone: () => undefined,
    onFailed,
  });

  const settle = (run: () => Promise<unknown>, done: string) =>
    mutation.mutate(
      { run, done },
      {
        onSuccess: () => {
          message.success(done);
          finish();
        },
      },
    );

  const approve = useMoneyMutation({
    mutationFn: (input: { fingerprint: string; bankBin?: string }) =>
      transfersApi.approve("refunds", refund.id, input),
    fallback: "Không thể duyệt chuyển tự động.",
    onDone: () => {
      message.success(APPROVED);
      finish();
    },
    onFailed: (error, { bankBin }) => {
      onPaymentFailed(error);
      const status = (error as { response?: { status?: number } }).response?.status;
      if (bankBin && status === 400) setBankRefused(true);
    },
  });

  const claim = useMoneyMutation({
    mutationFn: (checked: string[]) =>
      claimChecked("refunds", refund.id, checked, () => refundsApi.claim(refund.id)),
    fallback: "Không thể nhận chuyển tay.",
    // The guest may have changed the account since the list was loaded, so
    // everything needed to pay comes from this answer.
    onDone: (result) => {
      if ("toCheck" in result) {
        setToCheck(result.toCheck);
        openPanel("claim");
        return;
      }
      const { claimed } = result;
      openPanel(null);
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
      });
    },
    onFailed: onPaymentFailed,
  });

  const pending = mutation.isPending || claim.isPending || approve.isPending;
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
    if (panel === "claim") {
      claim.mutate(toCheck);
      return;
    }
    if (panel === "release") {
      settle(() => refundsApi.release(refund.id), "Đã trả lại yêu cầu hoàn tiền.");
      return;
    }
    const { run, done } = reasonPanels[panel];
    settle(() => run(refund.id, values.reason.trim()), done);
  };

  const confirmTransfer = async () => {
    const values = await transferForm.validateFields().catch(() => null);
    if (!values) return;
    const reference = values.transferReference.trim();
    const { paidTo } = values;
    const note = paidTo
      ? `${paidTo.bank.trim()}, ****${paidTo.digits}, ${paidTo.holder.trim()}`
      : values.adminNote?.trim();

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
              children: noAccount
                ? note
                : `${refund.bankName} · ${refund.accountNumber} · ${refund.accountHolder}`,
            },
            { key: "reference", label: "Mã giao dịch", children: reference },
          ]}
        />
      ),
      okText: "Đã chuyển đủ",
      cancelText: "Kiểm tra lại",
      centered: true,
      onOk: () =>
        settle(
          () =>
            refundsApi.complete(
              refund.id,
              reference,
              note || undefined,
            ),
          "Đã ghi nhận hoàn tiền.",
        ),
    });
  };

  const needsBank = actions.approve && !refund.bankBin;
  const bankName = refund.bankBin
    ? refund.bankName
    : banks.data?.find(({ bin }) => bin === chosenBank)?.name;
  const confirmApproval = () => {
    if (!bankName) return;
    // What is approved is what this dialog shows, even if the list is read
    // again behind it: the API refuses an old fingerprint.
    const input = {
      fingerprint: refund.fingerprint,
      ...(refund.bankBin ? {} : { bankBin: chosenBank }),
    };
    modal.confirm(
      approvalConfirm(
        {
          amount: refund.refundAmount,
          bankName: refund.bankBin
            ? bankName
            : `${bankName} (khách ghi: ${refund.bankName || "chưa ghi"})`,
          accountNumber: refund.accountNumber,
          accountHolder: refund.accountHolder,
        },
        () => approve.mutate(input),
      ),
    );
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
    // Cancelled by an admin: the note repeats the reason above.
    ...(refund.adminNote && refund.adminNote !== refund.reason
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
        {reasonPanel?.submit ??
          (panel === "claim" ? "Xác nhận nhận chuyển tay" : "Xác nhận trả lại")}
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
            settle(
              () => refundsApi.cancelBankUpdate(refund.id),
              "Đã rút yêu cầu cập nhật tài khoản.",
            )
          }
        >
          Rút yêu cầu cập nhật
        </Button>
      )}
      {actions.claim && (
        <Button
          type={noChannel ? "primary" : "default"}
          disabled={locked || !transfers.isSuccess}
          loading={claim.isPending}
          onClick={() => claim.mutate([])}
        >
          Nhận chuyển tay
        </Button>
      )}
      {actions.approve && (
        <Button
          type={noChannel ? "default" : "primary"}
          disabled={locked || Boolean(noChannel) || !bankName}
          loading={approve.isPending}
          onClick={confirmApproval}
        >
          Duyệt chuyển tự động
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
        <Button disabled={busy} onClick={onClose}>
          Đóng
        </Button>
      )}
    </Space>
  );

  return (
    <Modal
      open
      centered
      width={600}
      closable={!busy}
      mask={{ closable: false }}
      // Esc must not throw away a bank reference already typed.
      keyboard={!busy && !actions.settle}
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
        {waiting && unconfirmed.isUnknown(refund.id) && (
          <Alert type="warning" showIcon title={UNKNOWN_NOTICE} />
        )}
        {finished && (
          <Alert
            type="info"
            showIcon
            title="Lệnh chuyển đã có kết quả. Đóng và mở lại yêu cầu để xem trạng thái mới."
          />
        )}
        {actions.claim && !panel && !stale && (
          <Alert
            type="info"
            showIcon
            title={
              noAccount
                ? "Khách chưa khai tài khoản. Có thể liên hệ khách để lấy tài khoản, bấm “Nhận chuyển tay” rồi mới chuyển tiền."
                : noChannel
                ? `${noChannel} Muốn chuyển tay, bấm “Nhận chuyển tay” trước khi chuyển tiền để không ai chuyển trùng.`
                : "Muốn chuyển tay, bấm “Nhận chuyển tay” trước khi chuyển tiền để không ai chuyển trùng."
            }
          />
        )}
        {bankRefused && waiting && (
          <Alert
            type="info"
            showIcon
            title="Nếu ngân hàng của khách không nhận chuyển khoản tự động, hãy nhận chuyển tay hoặc yêu cầu khách cập nhật tài khoản."
          />
        )}

        <Descriptions column={1} bordered size="small" items={items} />

        {needsBank && !panel && (
          <Form.Item
            layout="vertical"
            label="Ngân hàng nhận tiền"
            htmlFor="refund-bank"
            style={{ margin: 0 }}
            extra={`Hệ thống chưa nhận ra “${refund.bankName}”. Chọn đúng ngân hàng để duyệt tự động.`}
          >
            <Select
              id="refund-bank"
              showSearch={{ optionFilterProp: "label" }}
              placeholder="Chọn ngân hàng"
              value={chosenBank}
              loading={banks.isLoading}
              disabled={locked}
              status={banks.isError ? "error" : undefined}
              onChange={setChosenBank}
              options={banks.data?.map(({ bin, name }) => ({ value: bin, label: name }))}
            />
          </Form.Item>
        )}

        <TransferHistory transfers={transfers} onFailed={onFailed} onDone={finish} />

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
            {noAccount ? (
              <>
                {paidToFields.map(({ name, label, pattern, message }) => (
                  <Form.Item
                    key={name}
                    name={["paidTo", name]}
                    label={label}
                    rules={[{ required: true, whitespace: true, pattern, message }]}
                  >
                    <Input
                      maxLength={name === "digits" ? 4 : 100}
                      inputMode={name === "digits" ? "numeric" : undefined}
                      autoComplete="off"
                    />
                  </Form.Item>
                ))}
                <Text type="secondary">
                  Khách nhận được ba thông tin này qua thông báo và email.
                </Text>
              </>
            ) : (
              <Form.Item name="adminNote" label="Ghi chú">
                <Input maxLength={500} />
              </Form.Item>
            )}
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
                            new Error(
                              panel === "claim"
                                ? "Cần kiểm tra trên payOS trước."
                                : "Cần xác nhận trước khi trả lại.",
                            ),
                          ),
                  },
                ]}
              >
                <Checkbox>
                  {panel === "claim"
                    ? `Đã tra ${toCheck.join(", ")} trên payOS: tiền chưa được chuyển`
                    : heldByOther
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
