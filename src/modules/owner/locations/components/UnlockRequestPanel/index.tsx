import { Alert, Button, Form, Input, Spin, Typography } from "antd";
import dayjs from "dayjs";
import { extractApiError } from "@shared/utils";
import { useLocationLock, useRequestUnlock } from "../../hooks/useLocationQueries";
import { NO_LOCK_REASON } from "../../utils/createLocationRequest";
import "./styles.scss";

const { Paragraph, Text } = Typography;
const timeOf = (value: string) => dayjs(value).format("DD/MM/YYYY HH:mm");

/** Why the location is locked, and the owner's way to have it unlocked. */
export function UnlockRequestPanel({ locationId }: { locationId: string }) {
  const [form] = Form.useForm<{ message: string }>();
  const lock = useLocationLock(locationId);
  const ask = useRequestUnlock(locationId, () => form.resetFields());

  const readError = lock.isError && (
    <Alert
      type="error"
      showIcon
      title={extractApiError(lock.error, "Không đọc được lý do khóa.")}
      action={
        <Button size="small" loading={lock.isFetching} onClick={() => void lock.refetch()}>
          Thử lại
        </Button>
      }
    />
  );
  if (!lock.data) return readError || <Spin aria-label="Đang đọc lý do khóa" />;

  const { isLocked, lockReason, lockedAt, unlockRequest } = lock.data;
  if (!isLocked) {
    return (
      <Alert
        type="success"
        showIcon
        title="Địa điểm đã được mở khóa. Đóng phần này rồi bật hoạt động lại trong danh sách."
      />
    );
  }

  return (
    <div className="unlock-request-panel tabular-nums">
      {readError}
      <Alert
        type="error"
        showIcon
        title={lockedAt ? `Địa điểm bị khóa từ ${timeOf(lockedAt)}` : "Địa điểm đang bị khóa"}
        description={
          <span className="unlock-request-panel__text">
            Lý do: {lockReason || NO_LOCK_REASON}
          </span>
        }
      />
      {unlockRequest?.status === "PENDING" ? (
        <Alert
          type="info"
          showIcon
          title={`Đang chờ quản trị viên xử lý · gửi ${timeOf(unlockRequest.createdAt)}`}
          description={
            <Paragraph className="unlock-request-panel__text">{unlockRequest.message}</Paragraph>
          }
        />
      ) : (
        <>
          {unlockRequest?.status === "REJECTED" && (
            <Alert
              type="warning"
              showIcon
              title="Yêu cầu trước bị từ chối"
              description={
                <div className="unlock-request-panel__text">
                  <div>Lý do: {unlockRequest.rejectReason}</div>
                  <Text type="secondary">Bạn đã gửi: {unlockRequest.message}</Text>
                </div>
              }
            />
          )}
          <Form
            form={form}
            layout="vertical"
            disabled={ask.isPending}
            onFinish={({ message }) => ask.mutate(message.trim())}
          >
            <Form.Item
              name="message"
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
              loading={ask.isPending}
              // The answer may already be in what is being read, or could not be.
              disabled={ask.isPending || lock.fetchStatus !== "idle" || lock.isError}
            >
              Gửi yêu cầu mở khóa
            </Button>
          </Form>
        </>
      )}
    </div>
  );
}
