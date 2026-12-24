import { Alert, Button, Form, Spin } from "antd";
import { LockNotice } from "@shared/components/LockNotice";
import { extractApiError } from "@shared/utils";
import { useLocationLock, useRequestUnlock } from "../../hooks/useLocationQueries";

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
    <LockNotice
      subject="Địa điểm"
      reason={lockReason}
      lockedAt={lockedAt}
      request={unlockRequest}
      form={form}
      isSending={ask.isPending}
      // The answer may already be in what is being read, or could not be.
      isDisabled={lock.fetchStatus !== "idle" || lock.isError}
      notice={readError}
      onAsk={(message) => ask.mutate(message)}
    />
  );
}
