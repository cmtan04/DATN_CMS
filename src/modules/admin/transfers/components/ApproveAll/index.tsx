import { useQuery } from "@tanstack/react-query";
import { Alert, App, Button, Flex, Modal, Space, Spin, Table, Typography } from "antd";
import { useState } from "react";
import type { Unconfirmed } from "@shared/hooks";
import { extractApiError, formatCurrency } from "@shared/utils";
import {
  previewKey,
  transfersApi,
  type ApprovalPreview,
  type TransferSource,
} from "../../api";
import { SENT_AT_ONCE } from "../../approval";
import { skipReasons } from "../../labels";
import { useMoneyMutation } from "../../useMoneyMutation";

const { Text } = Typography;

interface ApproveAllProps {
  source: TransferSource;
  unconfirmed: Unconfirmed;
}

/** Why this batch cannot be sent, or null when it can. */
const batchProblem = ({ count, configured, balance, totalAmount }: ApprovalPreview) => {
  if (!configured) return "Kênh chi tự động chưa được cấu hình.";
  if (count === 0) return "Không có khoản nào đủ điều kiện duyệt.";
  if (balance === null) return "Không đọc được số dư kênh chi. Vui lòng thử lại sau.";
  if (balance < totalAmount)
    return `Số dư kênh chi không đủ, còn thiếu ${formatCurrency(totalAmount - balance)}.`;
  return null;
};

function ApproveAllModal({
  source,
  unconfirmed,
  onClose,
}: ApproveAllProps & { onClose: () => void }) {
  const { message } = App.useApp();
  const [refused, setRefused] = useState(false);
  const preview = useQuery({
    queryKey: previewKey(source),
    queryFn: () => transfersApi.preview(source),
    // Only a list just read may be approved.
    gcTime: 0,
    staleTime: Infinity,
    refetchOnReconnect: false,
  });
  const batch = preview.data;

  const approve = useMoneyMutation({
    mutationFn: ({ ids, fingerprint }: ApprovalPreview) =>
      transfersApi.approveAll(source, { ids, fingerprint }),
    fallback: "Không duyệt được danh sách.",
    onDone: ({ approved, totalAmount }) => {
      message.success(
        `Đã duyệt ${approved} khoản, tổng ${formatCurrency(totalAmount)}. Đang chuyển tiền.`,
      );
      unconfirmed.changed();
      onClose();
    },
    onFailed: (error, { ids }) => {
      setRefused(true);
      unconfirmed.report(error, ids);
    },
  });

  const problem = batch ? batchProblem(batch) : null;
  const reading = preview.fetchStatus !== "idle";
  const ready =
    batch !== undefined &&
    !problem &&
    !reading &&
    !preview.isError &&
    !unconfirmed.isStale(preview.dataUpdatedAt);
  const doubtful = batch?.ids.some(unconfirmed.isUnknown);

  return (
    <Modal
      open
      centered
      width={720}
      title="Duyệt chuyển tự động"
      closable={!approve.isPending}
      keyboard={!approve.isPending}
      mask={{ closable: false }}
      onCancel={onClose}
      footer={
        <Space wrap>
          <Button disabled={approve.isPending} onClick={onClose}>
            Đóng
          </Button>
          <Button
            type="primary"
            className="tabular-nums"
            disabled={!ready}
            loading={approve.isPending}
            onClick={() => batch && approve.mutate(batch)}
          >
            {batch?.count
              ? `Duyệt ${batch.count} khoản · ${formatCurrency(batch.totalAmount)}`
              : "Duyệt"}
          </Button>
        </Space>
      }
    >
      <Space orientation="vertical" size={14} style={{ width: "100%", marginTop: 12 }}>
        {preview.isError && (
          <Alert
            type="error"
            showIcon
            title={extractApiError(preview.error, "Không tải được danh sách chờ duyệt.")}
            action={
              <Button size="small" onClick={() => void preview.refetch()}>
                Thử lại
              </Button>
            }
          />
        )}
        {!batch && !preview.isError && (
          <Flex justify="center" style={{ padding: 32 }}>
            <Spin description="Đang tải danh sách chờ duyệt" />
          </Flex>
        )}
        {batch && (
          <>
            {(refused || doubtful) && (
              <Alert
                type="warning"
                showIcon
                title={
                  doubtful
                    ? "Lần duyệt trước chưa rõ kết quả, hệ thống có thể vẫn đang xử lý. Khoản đã được duyệt sẽ không bị chuyển lần nữa."
                    : "Danh sách đã được tải lại. Hãy xem lại trước khi duyệt."
                }
              />
            )}
            <Flex justify="space-between" wrap gap={8} className="tabular-nums">
              <Text strong>
                {batch.count} khoản · {formatCurrency(batch.totalAmount)}
              </Text>
              {batch.balance !== null && (
                <Text>Số dư kênh chi {formatCurrency(batch.balance)}</Text>
              )}
            </Flex>
            {problem ? (
              <Alert type="info" showIcon title={problem} />
            ) : (
              <Alert type="warning" showIcon title={SENT_AT_ONCE} />
            )}
            {batch.items.length > 0 && (
              <Table
                size="small"
                rowKey="id"
                className="tabular-nums"
                loading={reading}
                pagination={false}
                scroll={{ y: 280, x: "max-content" }}
                dataSource={batch.items}
                columns={[
                  { title: "Mã khoản", dataIndex: "id", width: 130,
                    render: (id: number) =>
                      unconfirmed.isUnknown(id) ? `#${id} · chưa rõ` : `#${id}`,
                  },
                  {
                    title: "Số tiền",
                    dataIndex: "amount",
                    align: "right",
                    width: 140,
                    render: (amount: number) => formatCurrency(amount),
                  },
                  {
                    title: "Tài khoản nhận",
                    key: "account",
                    render: (_, item) => `${item.bankName} ${item.accountNumberMasked}`,
                  },
                  { title: "Chủ tài khoản", dataIndex: "accountHolder" },
                ]}
              />
            )}
            {batch.skipped.length > 0 && (
              <section aria-label="Khoản bị bỏ qua">
                <Text strong>Bỏ qua {batch.skipped.length} khoản</Text>
                <ul
                  className="tabular-nums"
                  style={{ margin: "4px 0 0", paddingInlineStart: 20, maxHeight: 140, overflowY: "auto" }}
                >
                  {batch.skipped.map(({ id, reason }) => (
                    <li key={id}>
                      #{id}: {skipReasons[reason] ?? reason}
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {batch.remaining > 0 && (
              <Text type="secondary">Còn {batch.remaining} khoản cho lượt sau.</Text>
            )}
          </>
        )}
      </Space>
    </Modal>
  );
}

export function ApproveAll(props: ApproveAllProps) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button type="primary" onClick={() => setOpen(true)}>
        Duyệt tất cả
      </Button>
      {open && <ApproveAllModal {...props} onClose={() => setOpen(false)} />}
    </>
  );
}
