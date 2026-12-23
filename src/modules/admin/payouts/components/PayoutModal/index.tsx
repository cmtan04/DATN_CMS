import { useIsMutating, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Alert,
  App,
  Button,
  Checkbox,
  Descriptions,
  Flex,
  Form,
  Input,
  Modal,
  Space,
  Spin,
  Tag,
  Typography,
  type DescriptionsProps,
} from "antd";
import dayjs from "dayjs";
import { useState } from "react";
import type { Unconfirmed } from "@shared/hooks";
import { extractApiError, formatCurrency } from "@shared/utils";
import {
  attemptsKnown,
  channelProblem,
  TRANSFER_POLL_MS,
  transfersApi,
  useChannelBalance,
  useTransfers,
} from "../../../transfers/api";
import { APPROVED, approvalConfirm, UNKNOWN_NOTICE } from "../../../transfers/approval";
import { TransferHistory } from "../../../transfers/components/TransferHistory";
import { useMoneyMutation } from "../../../transfers/useMoneyMutation";
import { payoutKey, payoutsApi, type AdminPayoutDetail } from "../../api";
import {
  isAutomaticTransfer,
  ownerName,
  payoutSource,
  payoutStatus,
} from "../../status";

const { Text } = Typography;

interface PayoutModalProps {
  id: number;
  adminId?: number;
  unconfirmed: Unconfirmed;
  onClose: () => void;
}

const dateTime = (value: string | null) =>
  value ? dayjs(value).format("DD/MM/YYYY HH:mm") : "-";

const historyLabels = {
  CLAIM: "Bắt đầu chuyển",
  RELEASE: "Trả lại hàng chờ",
  CONFIRM: "Ghi nhận đã chuyển",
};

const mustCheck = (text: string) => ({
  validator: (_: unknown, checked: boolean) =>
    checked ? Promise.resolve() : Promise.reject(new Error(text)),
});
const required = (text: string) => ({ required: true, whitespace: true, message: text });

function PayoutDetail({
  payout,
  adminId,
  stale,
  unconfirmed,
  onClose,
}: Omit<PayoutModalProps, "id"> & { payout: AdminPayoutDetail; stale: boolean }) {
  const { message, modal } = App.useApp();
  const queryClient = useQueryClient();
  const [panel, setPanel] = useState<"release" | "claim" | null>(null);
  const [panelForm] = Form.useForm<{ reason: string; confirmed: boolean }>();
  const [transferForm] = Form.useForm<{ transferReference: string }>();

  const channel = useChannelBalance();
  const noChannel = channelProblem(channel);
  const automatic = isAutomaticTransfer(payout);
  const manual = payout.status === "PROCESSING" && !payout.automatic;
  const waiting = payout.status === "PENDING" || payout.status === "FAILED";
  const payable = waiting && payout.hasBankAccount;
  // The API gives the full account only to an admin who may act: the holder,
  // or anyone once the holder is no longer an active admin.
  const account = manual ? payout.bank : null;
  const takenOver = account !== null && payout.claimedBy !== adminId;
  const canCopy = account !== null && !stale;

  const transfers = useTransfers(
    "payouts",
    payout.id,
    payout.status,
    automatic,
  );
  const failedTransfers = (transfers.data ?? []).filter(
    ({ status }) => status === "FAILED",
  );

  // Resolving or cancelling a transfer runs inside the history.
  const busy = useIsMutating() > 0;
  const onFailed = (error: unknown) => unconfirmed.report(error, []);
  const onPaymentFailed = (error: unknown) =>
    unconfirmed.report(error, [payout.id]);
  const finish = () => {
    unconfirmed.changed();
    onClose();
  };
  const closeWith = (text: string) => () => {
    message.success(text);
    finish();
  };

  const approve = useMoneyMutation({
    mutationFn: (fingerprint: string) =>
      transfersApi.approve("payouts", payout.id, { fingerprint }),
    fallback: "Không thể duyệt chuyển tự động.",
    onDone: closeWith(APPROVED),
    onFailed: onPaymentFailed,
  });
  const claim = useMoneyMutation({
    mutationFn: async () => {
      const claimed = await payoutsApi.claim(payout.id);
      // An older read still on its way must not overwrite this answer.
      await queryClient.cancelQueries({ queryKey: payoutKey(payout.id) });
      queryClient.setQueryData(payoutKey(payout.id), claimed);
    },
    fallback: "Không thể nhận chuyển tay.",
    onDone: () => setPanel(null),
    onFailed: onPaymentFailed,
  });
  const confirm = useMoneyMutation({
    mutationFn: (input: Parameters<typeof payoutsApi.confirm>[1]) =>
      payoutsApi.confirm(payout.id, input),
    fallback: "Không thể ghi nhận khoản chi.",
    onDone: closeWith("Đã ghi nhận chi trả."),
    onFailed,
  });
  const release = useMoneyMutation({
    mutationFn: (input: Parameters<typeof payoutsApi.release>[1]) =>
      payoutsApi.release(payout.id, input),
    fallback: "Không thể trả lại khoản chi.",
    onDone: closeWith("Đã trả khoản chi về hàng chờ."),
    onFailed,
  });

  const pending =
    approve.isPending || claim.isPending || confirm.isPending || release.isPending;
  const locked = stale || pending;

  const openPanel = (next: typeof panel) => {
    panelForm.resetFields();
    setPanel(next);
  };
  const submitPanel = async () => {
    const values = await panelForm.validateFields().catch(() => null);
    if (!values) return;
    if (panel === "claim") claim.mutate();
    else
      release.mutate({
        claimVersion: payout.claimVersion,
        reason: values.reason.trim(),
      });
  };

  const confirmApproval = () => {
    const { fingerprint, bankName, accountNumberMasked, accountHolder } = payout;
    if (!fingerprint) return;
    modal.confirm(
      approvalConfirm(
        {
          amount: payout.amount,
          bankName: bankName ?? "",
          accountNumber: accountNumberMasked ?? "",
          accountHolder: accountHolder ?? "",
        },
        () => approve.mutate(fingerprint),
      ),
    );
  };

  const confirmTransfer = async () => {
    const values = await transferForm.validateFields().catch(() => null);
    if (!values || !account) return;
    const input = {
      claimVersion: payout.claimVersion,
      transferReference: values.transferReference.trim(),
    };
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
              children: <Text strong>{formatCurrency(payout.amount)}</Text>,
            },
            {
              key: "account",
              label: "Tới",
              children: `${account.bankName} · ${account.accountNumber} · ${account.accountHolder}`,
            },
            { key: "reference", label: "Mã giao dịch", children: input.transferReference },
          ]}
        />
      ),
      okText: "Đã chuyển đủ",
      cancelText: "Kiểm tra lại",
      centered: true,
      onOk: () => confirm.mutate(input),
    });
  };

  const items: DescriptionsProps["items"] = [
    { key: "code", label: "Mã đặt phòng", children: payout.bookingCode ?? "-" },
    { key: "owner", label: "Chủ cơ sở", children: ownerName(payout) },
    { key: "source", label: "Nguồn tiền", children: payoutSource[payout.source] },
    ...(payout.source === "NO_SHOW"
      ? [
          {
            key: "guest",
            label: "Phản hồi của khách",
            children: payout.guestReplied ? "Khách có phản hồi" : "Khách không phản hồi",
          },
          {
            key: "reported",
            label: "Chủ cơ sở báo khách không đến",
            children: `${payout.ownerReportedNoShowCount} / ${payout.ownerFinishedCount} đơn đã kết thúc`,
          },
        ]
      : []),
    {
      key: "amount",
      label: "Số tiền",
      children: (
        <Text strong copyable={canCopy ? { text: String(payout.amount) } : false}>
          {formatCurrency(payout.amount)}
        </Text>
      ),
    },
    { key: "bank", label: "Ngân hàng", children: payout.bankName ?? "-" },
    {
      key: "account",
      label: "Số tài khoản",
      children: account ? (
        <Text copyable={canCopy}>{account.accountNumber}</Text>
      ) : (
        (payout.accountNumberMasked ?? "Chủ cơ sở chưa khai")
      ),
    },
    { key: "holder", label: "Chủ tài khoản", children: payout.accountHolder ?? "-" },
    { key: "created", label: "Ngày tạo", children: dateTime(payout.createdAt) },
    ...(payout.status === "PAID"
      ? [
          { key: "paid", label: "Đã chi lúc", children: dateTime(payout.paidAt) },
          { key: "reference", label: "Mã giao dịch", children: payout.transferReference },
        ]
      : []),
  ];

  return (
    <Space orientation="vertical" size={14} style={{ width: "100%", marginTop: 12 }}>
      <Tag color={payoutStatus(payout).color}>{payoutStatus(payout).label}</Tag>
      {stale && (
        <Alert
          type="warning"
          showIcon
          title={
            account
              ? "Chưa đọc lại được trạng thái khoản chi. Nếu chưa chuyển tiền, đừng chuyển lúc này. Nếu đã chuyển, vẫn ghi nhận được mã giao dịch."
              : "Chưa đọc lại được trạng thái khoản chi. Vui lòng đợi hoặc bấm tải lại."
          }
        />
      )}
      {manual && !account && (
        <Alert
          type="warning"
          showIcon
          title="Quản trị viên khác đang giữ khoản này. Không chuyển tiền: Chủ cơ sở có thể nhận hai lần."
        />
      )}
      {takenOver && (
        <Alert
          type="warning"
          showIcon
          title="Người nhận khoản này không còn là quản trị viên hoạt động và có thể đã chuyển tiền. Đối chiếu sao kê trước khi chuyển."
        />
      )}
      {manual && payout.bankAccountChangedSinceClaim && (
        <Alert
          type="warning"
          showIcon
          title="Chủ cơ sở đã đổi tài khoản sau khi khoản này được nhận. Đã chuyển thì ghi nhận bình thường; chưa chuyển thì trả lại rồi nhận lại để lấy tài khoản mới."
        />
      )}
      {waiting && !payout.hasBankAccount && (
        <Alert
          type="info"
          showIcon
          title="Chủ cơ sở chưa khai tài khoản nhận tiền nên chưa thể chi."
        />
      )}
      {waiting && payout.transferError && (
        <Alert
          type="error"
          showIcon
          title={`Lần chuyển gần nhất lỗi: ${payout.transferError}`}
        />
      )}
      {waiting && unconfirmed.isUnknown(payout.id) && (
        <Alert type="warning" showIcon title={UNKNOWN_NOTICE} />
      )}
      {payable && !panel && !stale && (
        <Alert
          type="info"
          showIcon
          title={`${noChannel ? `${noChannel} ` : ""}Muốn chuyển tay, bấm “Nhận chuyển tay” trước khi chuyển tiền để không ai chuyển trùng.`}
        />
      )}

      <Descriptions
        column={1}
        bordered
        size="small"
        className="tabular-nums"
        items={items}
      />

      <TransferHistory transfers={transfers} onFailed={onFailed} onDone={finish} />

      {payout.history.length > 0 && (
        <section aria-label="Lịch sử xử lý">
          <Text strong>Lịch sử xử lý</Text>
          <ul className="tabular-nums" style={{ margin: "4px 0 0", paddingInlineStart: 20 }}>
            {payout.history.map((entry, index) => (
              <li key={index}>
                {dateTime(entry.at)} · {historyLabels[entry.action]} ·{" "}
                {entry.adminName ?? `Quản trị viên #${entry.adminId}`}
                {entry.bankName && ` · ${entry.bankName} ${entry.accountNumberMasked}`}
                {entry.reason && ` · ${entry.reason}`}
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Stays mounted behind a panel so that what was typed is kept. */}
      {account && (
        <Form
          form={transferForm}
          layout="vertical"
          disabled={pending}
          style={panel ? { display: "none" } : undefined}
        >
          <Form.Item
            name="transferReference"
            label="Mã giao dịch ngân hàng"
            rules={[required("Vui lòng nhập mã giao dịch.")]}
          >
            <Input maxLength={100} autoComplete="off" />
          </Form.Item>
        </Form>
      )}

      {panel && (
        <Form form={panelForm} layout="vertical" disabled={locked}>
          {panel === "release" && (
            <Form.Item
              name="reason"
              label="Lý do trả lại"
              rules={[required("Vui lòng nhập lý do.")]}
            >
              <Input.TextArea rows={3} maxLength={500} showCount />
            </Form.Item>
          )}
          <Form.Item
            name="confirmed"
            valuePropName="checked"
            rules={[
              mustCheck(
                panel === "claim"
                  ? "Cần kiểm tra trên payOS trước."
                  : "Cần xác nhận trước khi trả lại.",
              ),
            ]}
          >
            <Checkbox>
              {panel === "claim"
                ? `Đã tra ${failedTransfers.map(({ referenceId }) => referenceId).join(", ")} trên payOS: tiền chưa được chuyển`
                : takenOver
                  ? "Đã đối chiếu sao kê: chưa có tiền nào được chuyển"
                  : "Tôi chắc chắn chưa chuyển tiền"}
            </Checkbox>
          </Form.Item>
        </Form>
      )}

      <Flex justify="flex-end" gap={8} wrap>
        {panel ? (
          <>
            <Button disabled={pending} onClick={() => openPanel(null)}>
              Quay lại
            </Button>
            <Button
              type="primary"
              disabled={stale}
              loading={pending}
              onClick={() => void submitPanel()}
            >
              {panel === "claim" ? "Xác nhận nhận chuyển tay" : "Xác nhận trả lại"}
            </Button>
          </>
        ) : (
          <>
            <Button disabled={busy} onClick={onClose}>
              Đóng
            </Button>
            {payable && (
              <>
                <Button
                  type={noChannel ? "primary" : "default"}
                  disabled={locked || !attemptsKnown(transfers)}
                  loading={claim.isPending}
                  onClick={() =>
                    failedTransfers.length > 0 ? openPanel("claim") : claim.mutate()
                  }
                >
                  Nhận chuyển tay
                </Button>
                <Button
                  type={noChannel ? "default" : "primary"}
                  disabled={locked || Boolean(noChannel) || !payout.fingerprint}
                  loading={approve.isPending}
                  onClick={confirmApproval}
                >
                  Duyệt chuyển tự động
                </Button>
              </>
            )}
            {account && (
              <>
                <Button disabled={locked} onClick={() => openPanel("release")}>
                  Trả lại
                </Button>
                {/* Money may already be gone, so this works on old data too. */}
                <Button
                  type="primary"
                  loading={pending}
                  onClick={() => void confirmTransfer()}
                >
                  Ghi nhận đã chuyển
                </Button>
              </>
            )}
          </>
        )}
      </Flex>
    </Space>
  );
}

export function PayoutModal({ id, ...props }: PayoutModalProps) {
  const detail = useQuery({
    queryKey: payoutKey(id),
    queryFn: async () => {
      const read = await payoutsApi.detail(id);
      if (read.status !== "PENDING" && read.status !== "FAILED") {
        props.unconfirmed.settle([id]);
      }
      return read;
    },
    refetchOnMount: "always",
    refetchInterval: ({ state }) =>
      state.data && isAutomaticTransfer(state.data) ? TRANSFER_POLL_MS : false,
  });
  const { data: payout } = detail;
  const busy = useIsMutating() > 0;

  return (
    <Modal
      open
      centered
      width={600}
      title="Khoản chi trả"
      footer={null}
      closable={!busy}
      mask={{ closable: false }}
      // Esc must not throw away a bank reference already typed.
      keyboard={!busy && payout?.status !== "PROCESSING"}
      onCancel={props.onClose}
    >
      {detail.isError && (
        <Alert
          type="error"
          showIcon
          title={extractApiError(detail.error, "Không tải được khoản chi.")}
          action={
            <Button size="small" onClick={() => void detail.refetch()}>
              Tải lại
            </Button>
          }
        />
      )}
      {!payout && !detail.isError && (
        <Flex justify="center" style={{ padding: 32 }}>
          <Spin description="Đang tải khoản chi" />
        </Flex>
      )}
      {payout && (
        <PayoutDetail
          {...props}
          payout={payout}
          // A copy kept from an earlier visit may show a hold that is gone.
          stale={
            detail.isError ||
            !detail.isFetchedAfterMount ||
            props.unconfirmed.isStale(detail.dataUpdatedAt)
          }
        />
      )}
    </Modal>
  );
}
