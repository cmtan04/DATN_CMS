import { Alert, App, Button, Form, Input, Modal, Space } from "antd";
import { useState } from "react";
import { useConfirmedAction } from "@shared/hooks";
import { formatCurrency, isOutcomeUnknown } from "@shared/utils";
import {
  bookingClosureKeys,
  bookingsApi,
  sendIfUnchanged,
  type AdminBookingRow,
} from "../../api";
import { bookingActions, CHECKED_IN, statusOf } from "../../status";

interface CancelBookingModalProps {
  booking: AdminBookingRow;
  onClose: () => void;
  onDone: () => void;
}

export function CancelBookingModal({ booking, onClose, onDone }: CancelBookingModalProps) {
  const { message } = App.useApp();
  const [form] = Form.useForm<{ reason: string }>();
  /** The booking as shown here: what the admin agrees to. */
  const [seen, setSeen] = useState(booking);
  const changed = seen !== booking;
  const allowed = bookingActions(seen).cancel;
  const { label } = statusOf(seen.status);

  const cancel = useConfirmedAction({
    mutationFn: (reason: string) =>
      sendIfUnchanged(seen, () => bookingsApi.cancel(seen.id, reason)),
    fallback: "Không thể hủy đơn.",
    refresh: bookingClosureKeys,
    onDone: (answer) => {
      if ("changed" in answer) {
        setSeen(answer.changed);
        return;
      }
      const { refundAmount } = answer.result;
      message.success(
        refundAmount > 0
          ? `Đã hủy đơn. Khách được hoàn ${formatCurrency(refundAmount)}, chờ khách khai tài khoản.`
          : "Đã hủy đơn. Chưa ghi nhận tiền cọc; nếu tiền đến sau, khách được hoàn 100%.",
      );
      onDone();
    },
  });
  /** An earlier attempt may have been carried out although no answer came. */
  const [unsure, setUnsure] = useState(false);
  const noteOutcome = (error: unknown) => isOutcomeUnknown(error) && setUnsure(true);
  const sentNote = unsure
    ? "Có thể lần gửi trước của bạn đã được thực hiện."
    : "Chưa gửi gì.";
  const pending = cancel.isPending;

  return (
    <Modal
      open
      centered
      title={`Hủy đơn ${seen.bookingCode}`}
      closable={!pending}
      keyboard={!pending}
      mask={{ closable: false }}
      onCancel={onClose}
      footer={[
        <Button key="back" disabled={pending} onClick={onClose}>
          Quay lại
        </Button>,
        <Button
          key="submit"
          danger
          type="primary"
          disabled={!allowed}
          loading={pending}
          onClick={() => form.submit()}
        >
          {seen.depositAmount > 0 ? "Hủy đơn và hoàn cọc" : "Hủy đơn"}
        </Button>,
      ]}
    >
      <Space orientation="vertical" size={14} style={{ width: "100%" }}>
        {!allowed ? (
          <Alert
            type="error"
            showIcon
            title={`Đơn đã chuyển sang “${label}”, không còn hủy được. ${sentNote}`}
          />
        ) : (
          <>
            {changed && (
              <Alert
                type="error"
                showIcon
                title={`Đơn vừa thay đổi (${label}) nên chưa hủy. Xem lại số tiền rồi xác nhận lại.`}
              />
            )}
            <Alert
              type="warning"
              showIcon
              className="tabular-nums"
              title={
                seen.depositAmount > 0
                  ? `Khách được hoàn 100% cọc: ${formatCurrency(seen.depositAmount)}. Chủ cơ sở không được chia. Không hoàn tác được.`
                  : "Chưa ghi nhận tiền cọc. Nếu tiền đến sau, khách được hoàn 100%. Không hoàn tác được."
              }
            />
            {seen.status === CHECKED_IN && (
              <Alert type="warning" showIcon title="Đơn đang ghi nhận khách đã nhận phòng." />
            )}
          </>
        )}
        <Form
          form={form}
          layout="vertical"
          disabled={pending || !allowed}
          onFinish={({ reason }) => cancel.mutate(reason.trim(), { onError: noteOutcome })}
        >
          <Form.Item
            name="reason"
            label="Lý do hủy"
            extra="Gửi cho cả khách và Chủ cơ sở."
            rules={[{ required: true, whitespace: true, message: "Vui lòng nhập lý do hủy." }]}
          >
            <Input.TextArea rows={3} maxLength={500} showCount />
          </Form.Item>
        </Form>
      </Space>
    </Modal>
  );
}
