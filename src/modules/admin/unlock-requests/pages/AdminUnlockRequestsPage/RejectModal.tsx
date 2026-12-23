import { Form, Input, Modal } from "antd";
import { useConfirmedAction } from "@shared/hooks";
import { unlockRequestsApi, unlockRequestsKey, type AdminUnlockRequest } from "../../api";

interface RejectModalProps {
  request: AdminUnlockRequest;
  /** The request may be decided already. */
  isStale: boolean;
  onClose: () => void;
}

export function RejectModal({ request, isStale, onClose }: RejectModalProps) {
  const [form] = Form.useForm<{ reason: string }>();
  const reject = useConfirmedAction({
    mutationFn: (reason: string) => unlockRequestsApi.reject(request.id, reason),
    fallback: "Không từ chối được yêu cầu.",
    refresh: [unlockRequestsKey],
    onDone: onClose,
  });

  return (
    <Modal
      open
      centered
      title={`Từ chối mở khóa "${request.location.name}"`}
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
      <Form
        form={form}
        layout="vertical"
        disabled={reject.isPending}
        onFinish={({ reason }) => reject.mutate(reason.trim())}
      >
        <Form.Item
          name="reason"
          label="Lý do từ chối"
          extra="Gửi cho Chủ cơ sở. Địa điểm vẫn bị khóa, họ có thể sửa rồi gửi lại."
          rules={[{ required: true, whitespace: true, message: "Vui lòng nhập lý do." }]}
        >
          <Input.TextArea rows={3} maxLength={500} showCount />
        </Form.Item>
      </Form>
    </Modal>
  );
}
