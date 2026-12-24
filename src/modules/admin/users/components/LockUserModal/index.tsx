import { Form, Input, Modal } from "antd";

interface LockUserModalProps {
  name: string;
  isSending: boolean;
  onLock: (reason: string) => void;
  onClose: () => void;
}

export function LockUserModal({ name, isSending, onLock, onClose }: LockUserModalProps) {
  const [form] = Form.useForm<{ reason: string }>();

  return (
    <Modal
      open
      centered
      title={`Khóa tài khoản "${name}"`}
      okText="Khóa tài khoản"
      cancelText="Hủy"
      okButtonProps={{ danger: true, loading: isSending }}
      cancelButtonProps={{ disabled: isSending }}
      closable={!isSending}
      keyboard={!isSending}
      mask={{ closable: false }}
      onOk={() => form.submit()}
      onCancel={onClose}
    >
      <p>Người này sẽ không đăng nhập hay đặt phòng được cho tới khi được mở khóa.</p>
      <Form
        form={form}
        layout="vertical"
        disabled={isSending}
        onFinish={({ reason }) => onLock(reason.trim())}
      >
        <Form.Item
          name="reason"
          label="Lý do"
          extra="Người này thấy lý do khi đăng nhập."
          rules={[{ required: true, whitespace: true, message: "Vui lòng nhập lý do." }]}
        >
          <Input.TextArea rows={3} maxLength={500} showCount />
        </Form.Item>
      </Form>
    </Modal>
  );
}
