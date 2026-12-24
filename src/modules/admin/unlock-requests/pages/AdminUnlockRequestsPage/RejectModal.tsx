import { Form, Input, Modal } from "antd";
import type { ReactNode } from "react";
import { useConfirmedAction } from "@shared/hooks";
import { unlockRequestsKey } from "../../api";

interface RejectModalProps {
  name: string;
  note: string;
  /** The request may be decided already. */
  isStale: boolean;
  notice: ReactNode;
  onReject: (reason: string) => Promise<unknown>;
  onClose: () => void;
}

export function RejectModal({
  name,
  note,
  isStale,
  notice,
  onReject,
  onClose,
}: RejectModalProps) {
  const [form] = Form.useForm<{ reason: string }>();
  const reject = useConfirmedAction({
    mutationFn: onReject,
    fallback: "Không từ chối được yêu cầu.",
    refresh: [unlockRequestsKey],
    onDone: onClose,
  });

  return (
    <Modal
      open
      centered
      title={`Từ chối mở khóa "${name}"`}
      okText="Từ chối yêu cầu"
      cancelText="Quay lại"
      okButtonProps={{ danger: true, loading: reject.isPending, disabled: isStale }}
      cancelButtonProps={{ disabled: reject.isPending }}
      closable={!reject.isPending}
      keyboard={!reject.isPending}
      mask={{ closable: false }}
      onOk={() => form.submit()}
      onCancel={onClose}
    >
      {notice}
      <Form
        form={form}
        layout="vertical"
        disabled={reject.isPending}
        onFinish={({ reason }) => reject.mutate(reason.trim())}
      >
        <Form.Item
          name="reason"
          label="Lý do từ chối"
          extra={note}
          rules={[{ required: true, whitespace: true, message: "Vui lòng nhập lý do." }]}
        >
          <Input.TextArea rows={3} maxLength={500} showCount />
        </Form.Item>
      </Form>
    </Modal>
  );
}
