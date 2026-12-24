import { Alert, Button, Form, Input, Typography, type FormInstance } from "antd";
import dayjs from "dayjs";
import type { ReactNode } from "react";
import type { UnlockRequest } from "@shared/types";
import { NO_LOCK_REASON } from "@shared/utils";
import "./styles.scss";

const { Paragraph, Text } = Typography;
const timeOf = (value: string) => dayjs(value).format("DD/MM/YYYY HH:mm");

interface LockNoticeProps {
  /** What is locked, starting the sentence. */
  subject: string;
  reason: string | null;
  lockedAt: string | null;
  /** The newest one since the lock. */
  request: UnlockRequest | null;
  form: FormInstance<{ message: string }>;
  isSending: boolean;
  /** What is shown may be out of date. */
  isDisabled: boolean;
  /** Goes first, e.g. a failed read. */
  notice?: ReactNode;
  onAsk: (message: string) => void;
}

/** Why something is locked, and the way to ask for unlocking it. */
export function LockNotice({
  subject,
  reason,
  lockedAt,
  request,
  form,
  isSending,
  isDisabled,
  notice,
  onAsk,
}: LockNoticeProps) {
  return (
    <div className="lock-notice tabular-nums">
      {notice}
      <Alert
        type="error"
        showIcon
        title={lockedAt ? `${subject} bị khóa từ ${timeOf(lockedAt)}` : `${subject} đang bị khóa`}
        description={
          <span className="lock-notice__text">Lý do: {reason || NO_LOCK_REASON}</span>
        }
      />
      {request?.status === "PENDING" ? (
        <Alert
          type="info"
          showIcon
          title={`Đang chờ quản trị viên xử lý · gửi ${timeOf(request.createdAt)}`}
          description={<Paragraph className="lock-notice__text">{request.message}</Paragraph>}
        />
      ) : (
        <>
          {request?.status === "REJECTED" && (
            <Alert
              type="warning"
              showIcon
              title="Yêu cầu trước bị từ chối"
              description={
                <div className="lock-notice__text">
                  <div>Lý do: {request.rejectReason}</div>
                  <Text type="secondary">Bạn đã gửi: {request.message}</Text>
                </div>
              }
            />
          )}
          <Form
            form={form}
            layout="vertical"
            disabled={isSending}
            onFinish={({ message }) => onAsk(message.trim())}
          >
            <Form.Item
              name="message"
              preserve={false}
              label="Lời nhắn cho quản trị viên"
              rules={[{ required: true, whitespace: true, message: "Vui lòng nhập lời nhắn." }]}
            >
              <Input.TextArea
                rows={4}
                maxLength={1000}
                showCount
                placeholder="Nêu những gì bạn đã sửa để được mở khóa"
              />
            </Form.Item>
            <Button
              type="primary"
              htmlType="submit"
              loading={isSending}
              disabled={isSending || isDisabled}
            >
              Gửi yêu cầu mở khóa
            </Button>
          </Form>
        </>
      )}
    </div>
  );
}
