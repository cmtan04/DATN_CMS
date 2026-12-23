import { Alert, App, Button, Form, Input, Modal, Radio, Space, Typography } from "antd";
import { useState } from "react";
import { useConfirmedAction } from "@shared/hooks";
import { isOutcomeUnknown } from "@shared/utils";
import {
  bookingClosureKeys,
  bookingsApi,
  sendIfUnchanged,
  type AdminBookingRow,
} from "../../api";
import { bookingActions, ownerShare, statusOf } from "../../status";

const { Text } = Typography;

interface DecisionModalProps {
  booking: AdminBookingRow;
  /** Cancel with a full refund instead of deciding who is right. */
  onCancelBooking: () => void;
  onClose: () => void;
  onDone: () => void;
}

export function DecisionModal({ booking, onCancelBooking, onClose, onDone }: DecisionModalProps) {
  const { message } = App.useApp();
  const [form] = Form.useForm<{ guestStayed: boolean; note: string }>();
  const [seen, setSeen] = useState(booking);
  const allowed = bookingActions(seen).decide;

  const decide = useConfirmedAction({
    mutationFn: (input: { guestStayed: boolean; note: string }) =>
      sendIfUnchanged(seen, () => bookingsApi.decide(seen.id, input)),
    fallback: "Không thể gửi kết luận.",
    refresh: bookingClosureKeys,
    onDone: (answer) => {
      if ("changed" in answer) {
        setSeen(answer.changed);
        return;
      }
      message.success("Đã gửi kết luận.");
      onDone();
    },
  });
  /** An earlier attempt may have been carried out although no answer came. */
  const [unsure, setUnsure] = useState(false);
  const noteOutcome = (error: unknown) => isOutcomeUnknown(error) && setUnsure(true);
  const sentNote = unsure
    ? "Có thể lần gửi trước của bạn đã được thực hiện."
    : "Chưa gửi gì.";
  const pending = decide.isPending;

  const options = [
    {
      value: true,
      label: "Khách đã đến ở",
      effect: "Đơn hoàn tất. Không hoàn cọc cho khách, không chia cọc cho Chủ cơ sở.",
    },
    {
      value: false,
      label: "Khách không đến",
      effect: seen.noShowReportedByOwner
        ? `Khách không được hoàn cọc. Khoản chi một nửa cọc (${ownerShare(seen.depositAmount)}) chờ duyệt cho Chủ cơ sở.`
        : "Khách không được hoàn cọc. Chủ cơ sở không báo nên không được chia.",
    },
  ];

  return (
    <Modal
      open
      centered
      title={`Kết luận tranh chấp ${seen.bookingCode}`}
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
          type="primary"
          disabled={!allowed}
          loading={pending}
          onClick={() => form.submit()}
        >
          Gửi kết luận
        </Button>,
      ]}
    >
      <Space orientation="vertical" size={14} style={{ width: "100%" }}>
        {seen !== booking && (
          <Alert
            type="error"
            showIcon
            title={
              allowed
                ? "Đơn vừa thay đổi nên chưa gửi. Xem lại rồi xác nhận lại."
                : `Đơn đã chuyển sang “${statusOf(seen.status).label}” hoặc đã chốt, không còn kết luận được. ${sentNote}`
            }
          />
        )}
        {seen.arrivalNote && (
          <Alert type="info" showIcon title="Lời khách" description={seen.arrivalNote} />
        )}
        <Form
          form={form}
          layout="vertical"
          disabled={pending || !allowed}
          onFinish={({ guestStayed, note }) =>
            decide.mutate({ guestStayed, note: note.trim() }, { onError: noteOutcome })
          }
        >
          <Form.Item
            name="guestStayed"
            label="Kết luận"
            rules={[{ required: true, message: "Vui lòng chọn kết luận." }]}
          >
            <Radio.Group>
              <Space orientation="vertical">
                {options.map(({ value, label, effect }) => (
                  <Radio key={label} value={value}>
                    {label}
                    <br />
                    <Text type="secondary" className="tabular-nums">
                      {effect}
                    </Text>
                  </Radio>
                ))}
              </Space>
            </Radio.Group>
          </Form.Item>
          <Form.Item
            name="note"
            label="Ghi chú"
            extra="Gửi cho cả khách và Chủ cơ sở."
            rules={[{ required: true, whitespace: true, message: "Vui lòng nhập ghi chú." }]}
          >
            <Input.TextArea rows={3} maxLength={500} showCount />
          </Form.Item>
        </Form>
        <Text type="secondary">
          Cơ sở không đón khách?{" "}
          <Button
            type="link"
            size="small"
            style={{ padding: 0 }}
            disabled={pending || !allowed}
            onClick={onCancelBooking}
          >
            Hủy đơn để hoàn 100% cọc
          </Button>
        </Text>
      </Space>
    </Modal>
  );
}
