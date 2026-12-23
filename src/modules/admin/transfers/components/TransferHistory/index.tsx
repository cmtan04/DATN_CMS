import type { UseQueryResult } from "@tanstack/react-query";
import { Alert, App, Button, Flex, Form, Input, Radio, Space, Tag, Typography } from "antd";
import dayjs from "dayjs";
import { extractApiError, formatCurrency } from "@shared/utils";
import { transfersApi, type Resolution, type Transfer } from "../../api";
import { transferStatus } from "../../labels";
import { useMoneyMutation } from "../../useMoneyMutation";

const { Text } = Typography;

interface TransferHistoryProps {
  transfers: UseQueryResult<Transfer[]>;
  onFailed: (error: unknown) => void;
  onDone: () => void;
}

interface ResolutionValues {
  outcome: Resolution["outcome"];
  transferReference?: string;
  note: string;
}

function ResolveForm({
  transfer,
  onFailed,
  onDone,
}: { transfer: Transfer } & Omit<TransferHistoryProps, "transfers">) {
  const { message, modal } = App.useApp();
  const [form] = Form.useForm<ResolutionValues>();
  const sent = Form.useWatch("outcome", form) === "SENT";

  const resolve = useMoneyMutation({
    mutationFn: (resolution: Resolution) =>
      transfersApi.resolve(transfer.id, resolution),
    fallback: "Không ghi nhận được kết luận.",
    onDone: () => {
      message.success("Đã ghi nhận kết luận.");
      onDone();
    },
    onFailed,
  });

  const submit = async () => {
    const values = await form.validateFields().catch(() => null);
    if (!values) return;
    const note = values.note.trim();
    const resolution: Resolution =
      values.outcome === "SENT"
        ? {
            outcome: "SENT",
            transferReference: values.transferReference?.trim() ?? "",
            note,
          }
        : { outcome: "NOT_SENT", note };

    modal.confirm({
      title:
        resolution.outcome === "SENT"
          ? "Kết luận tiền đã chuyển?"
          : "Kết luận tiền chưa chuyển?",
      content:
        resolution.outcome === "SENT"
          ? `Khoản ${formatCurrency(transfer.amount)} sẽ được ghi nhận là đã trả, mã giao dịch ${resolution.transferReference}.`
          : `Khoản ${formatCurrency(transfer.amount)} sẽ về “Chuyển lỗi” và có thể được chuyển lại.`,
      okText: "Xác nhận kết luận",
      cancelText: "Kiểm tra lại",
      centered: true,
      onOk: () => resolve.mutate(resolution),
    });
  };

  return (
    <Form
      form={form}
      layout="vertical"
      disabled={resolve.isPending}
      style={{ marginTop: 8 }}
    >
      <Alert
        type="warning"
        showIcon
        style={{ marginBottom: 12 }}
        title={
          <>
            Lệnh chưa rõ kết quả. Tra mã <Text copyable>{transfer.referenceId}</Text> trên
            payOS rồi kết luận.
          </>
        }
      />
      <Form.Item
        name="outcome"
        label="Kết quả trên payOS"
        rules={[{ required: true, message: "Vui lòng chọn kết quả." }]}
      >
        <Radio.Group
          options={[
            { value: "SENT", label: "Tiền đã chuyển" },
            { value: "NOT_SENT", label: "Tiền chưa chuyển" },
          ]}
        />
      </Form.Item>
      {sent && (
        <Form.Item
          name="transferReference"
          label="Mã giao dịch của ngân hàng"
          rules={[
            { required: true, whitespace: true, message: "Vui lòng nhập mã giao dịch." },
          ]}
        >
          <Input maxLength={100} autoComplete="off" />
        </Form.Item>
      )}
      <Form.Item
        name="note"
        label="Căn cứ kết luận"
        rules={[
          { required: true, whitespace: true, message: "Vui lòng nêu căn cứ." },
        ]}
      >
        <Input.TextArea rows={2} maxLength={500} />
      </Form.Item>
      <Button type="primary" loading={resolve.isPending} onClick={() => void submit()}>
        Gửi kết luận
      </Button>
    </Form>
  );
}

function CancelButton({
  transfer,
  onFailed,
  onDone,
}: { transfer: Transfer } & Omit<TransferHistoryProps, "transfers">) {
  const { message, modal } = App.useApp();
  const cancel = useMoneyMutation({
    mutationFn: () => transfersApi.cancel(transfer.id),
    fallback: "Không hủy được lệnh.",
    onDone: () => {
      message.success("Đã hủy lệnh chuyển.");
      onDone();
    },
    onFailed,
  });

  return (
    <Button
      size="small"
      danger
      loading={cancel.isPending}
      onClick={() =>
        modal.confirm({
          title: "Hủy lệnh chưa gửi?",
          content: "Khoản này sẽ về “Chuyển lỗi” để duyệt lại sau.",
          okText: "Xác nhận hủy lệnh",
          okButtonProps: { danger: true },
          cancelText: "Giữ lệnh",
          centered: true,
          onOk: () => cancel.mutate(),
        })
      }
    >
      Hủy lệnh
    </Button>
  );
}

const dateTime = (value: string) => dayjs(value).format("DD/MM/YYYY HH:mm");

/** Every automatic attempt for one refund or payout, newest first. */
export function TransferHistory({ transfers, ...handlers }: TransferHistoryProps) {
  const failure = transfers.isError && (
      <Alert
        type="error"
        showIcon
        title={extractApiError(transfers.error, "Không tải được lịch sử chuyển tự động.")}
        action={
          <Button size="small" onClick={() => void transfers.refetch()}>
            Thử lại
          </Button>
        }
      />
  );
  if (transfers.isLoading) {
    return <Text type="secondary">Đang tải lịch sử chuyển tự động…</Text>;
  }
  if (!transfers.data?.length) return failure || null;

  return (
    <section aria-label="Lịch sử chuyển tự động">
      {/* Above the list, which may hold a conclusion being typed. */}
      {failure}
      <Text strong>Lịch sử chuyển tự động</Text>
      <Flex vertical gap={12} style={{ marginTop: 8 }}>
        {transfers.data.map((transfer) => (
          <div key={transfer.id} className="tabular-nums">
            <Flex justify="space-between" align="center" gap={8} wrap>
              <Space size={8} wrap>
                <Text>Lần {transfer.attempt}</Text>
                <Tag color={transferStatus[transfer.status].color}>
                  {transferStatus[transfer.status].label}
                </Tag>
                <Text type="secondary">{dateTime(transfer.createdAt)}</Text>
              </Space>
              {transfer.status === "QUEUED" && (
                <CancelButton transfer={transfer} {...handlers} />
              )}
            </Flex>
            <div>
              {formatCurrency(transfer.amount)} · {transfer.bankName}{" "}
              {transfer.accountNumberMasked} · {transfer.accountHolder}
            </div>
            {transfer.recipientName && (
              <div>Người nhận theo ngân hàng: {transfer.recipientName}</div>
            )}
            <Text type="secondary">
              Mã lệnh {transfer.referenceId}
              {transfer.bankReference && ` · Mã giao dịch ${transfer.bankReference}`}
            </Text>
            {transfer.errorMessage && (
              <div>
                <Text type="danger">{transfer.errorMessage}</Text>
              </div>
            )}
            {transfer.resolveNote && <div>Kết luận: {transfer.resolveNote}</div>}
            {transfer.needsResolution && (
              <ResolveForm transfer={transfer} {...handlers} />
            )}
          </div>
        ))}
      </Flex>
    </section>
  );
}
