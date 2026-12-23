import { useQuery } from "@tanstack/react-query";
import { Alert, App, Button, Form, Input, Modal, Radio, Space, Spin, Typography } from "antd";
import { useState } from "react";
import { useConfirmedAction } from "@shared/hooks";
import type { LocationRecord } from "@shared/types";
import { extractApiError, formatCurrency } from "@shared/utils";
import { bookingClosureKeys } from "../../../bookings/api";
import { locationApi, type LocationStatusResult } from "../../api/location.api";
import { adminLocationQueryKeys } from "../../hooks/queryKeys";

const { Text } = Typography;

interface LockLocationModalProps {
  location: LocationRecord;
  onClose: () => void;
}

interface LockForm {
  bookings?: "cancel" | "keep";
  reason: string;
}

/**
 * Locks a location after showing whom it affects, and cancels its upcoming
 * bookings if asked to. A location already locked only gets the second part.
 */
export function LockLocationModal({ location, onClose }: LockLocationModalProps) {
  const { message } = App.useApp();
  const [form] = Form.useForm<LockForm>();
  const [locked, setLocked] = useState(location.status === "locked");
  const [result, setResult] = useState<LocationStatusResult["bookings"]>();
  /** What happened between reading the count and locking. */
  const [notice, setNotice] = useState<string>();

  const upcoming = useQuery({
    queryKey: adminLocationQueryKeys.upcoming(location.id),
    queryFn: () => locationApi.getUpcomingBookings(location.id),
    staleTime: 0,
    gcTime: 0,
  });
  const count = upcoming.data?.count ?? 0;
  // After any action the count is read again before the next one.
  const fresh = upcoming.isSuccess && upcoming.fetchStatus === "idle";

  const lock = useConfirmedAction({
    mutationFn: async ({ lockReason, cancelBookings }: {
      lockReason: string;
      cancelBookings: boolean;
    }) => {
      const { bookings } = await locationApi.updateLocationStatus(location.id, {
        isLocked: true,
        lockReason,
        ...(count > 0 ? { cancelBookings } : {}),
      });
      // A guest may have booked before the lock took effect.
      const left = cancelBookings
        ? undefined
        : await locationApi
            .getUpcomingBookings(location.id)
            .then((after) => after.count)
            .catch(() => null);
      return { bookings, left };
    },
    fallback: "Không thể khóa địa điểm.",
    refresh: bookingClosureKeys,
    onDone: ({ bookings, left }) => {
      setLocked(true);
      setResult(bookings);
      if (bookings) return;
      if (left === null) {
        setNotice("Địa điểm đã khóa, nhưng chưa rõ còn bao nhiêu đơn sắp tới.");
      } else if (left !== undefined && left > count) {
        setNotice(
          `Địa điểm đã khóa. Có thêm ${left - count} đơn được đặt ngay trước khi khóa.`,
        );
      } else {
        message.success("Đã khóa địa điểm thành công.");
        onClose();
      }
    },
  });
  const pending = lock.isPending;
  const nothingLeft = locked && fresh && count === 0;

  const submit = ({ bookings, reason }: LockForm) => {
    setNotice(undefined);
    lock.mutate({
      lockReason: reason.trim(),
      cancelBookings: count > 0 && (locked || bookings === "cancel"),
    });
  };

  return (
    <Modal
      open
      centered
      title={locked ? "Hủy đơn sắp tới" : "Khóa địa điểm vi phạm"}
      closable={!pending}
      keyboard={!pending}
      mask={{ closable: false }}
      onCancel={onClose}
      footer={[
        <Button key="back" disabled={pending} onClick={onClose}>
          {locked ? "Đóng" : "Quay lại"}
        </Button>,
        !nothingLeft && (
          <Button
            key="submit"
            danger
            type="primary"
            disabled={!fresh}
            loading={pending}
            onClick={() => form.submit()}
          >
            {!locked ? "Khóa địa điểm" : `${result ? "Hủy tiếp" : "Hủy"} ${count} đơn`}
          </Button>
        ),
      ]}
    >
      <Space orientation="vertical" size={14} style={{ width: "100%" }} className="tabular-nums">
        <Text strong>{location.title}</Text>

        {result && (
          <Alert
            type={result.remaining > 0 ? "warning" : "success"}
            showIcon
            title={`Địa điểm đã khóa. Đã hủy ${result.cancelled} đơn · ${result.failed.length} đơn lỗi · Còn ${result.remaining} đơn.`}
          />
        )}
        {notice && <Alert type="warning" showIcon title={notice} />}

        {upcoming.isError ? (
          <Alert
            type="error"
            showIcon
            title={extractApiError(upcoming.error, "Không đọc được số đơn sắp tới.")}
            description="Cần biết khóa ảnh hưởng tới ai trước khi thao tác."
            action={
              <Button size="small" loading={upcoming.isFetching} onClick={() => void upcoming.refetch()}>
                Thử lại
              </Button>
            }
          />
        ) : !upcoming.data ? (
          <Spin aria-label="Đang đọc số đơn sắp tới" />
        ) : count === 0 ? (
          <Alert type="info" showIcon title="Không còn đơn sắp tới." />
        ) : (
          <Alert
            type="warning"
            showIcon
            title={`${count} đơn sắp tới · ${upcoming.data.paidCount} đơn đã trả cọc · Tổng cọc ${formatCurrency(upcoming.data.depositTotal)}`}
            description="Gồm cả đơn đã tới giờ nhưng chưa ghi nhận nhận phòng. Đơn đã nhận phòng không bị ảnh hưởng."
          />
        )}

        {!nothingLeft && (
          <Form form={form} layout="vertical" disabled={pending} onFinish={submit}>
            {count > 0 && !locked && (
              <Form.Item
                name="bookings"
                label="Các đơn sắp tới"
                rules={[{ required: true, message: "Vui lòng chọn hủy hay giữ các đơn." }]}
              >
                <Radio.Group>
                  <Space orientation="vertical">
                    <Radio value="cancel">Hủy hết và hoàn 100% cọc. Không hoàn tác được.</Radio>
                    <Radio value="keep">Giữ các đơn này</Radio>
                  </Space>
                </Radio.Group>
              </Form.Item>
            )}
            <Form.Item
              name="reason"
              label="Lý do"
              extra={
                count > 0
                  ? "Gửi cho Chủ cơ sở. Khi hủy đơn, khách cũng nhận được lý do này."
                  : "Gửi cho Chủ cơ sở."
              }
              rules={[{ required: true, whitespace: true, message: "Vui lòng nhập lý do." }]}
            >
              <Input.TextArea
                rows={3}
                maxLength={500}
                showCount
                placeholder={
                  locked
                    ? "Nhập lý do hủy đơn (bắt buộc)"
                    : "Nhập lý do khóa địa điểm (bắt buộc)"
                }
              />
            </Form.Item>
            {locked && (
              <Text type="secondary">
                Khách được hoàn 100% cọc, không hoàn tác được. Địa điểm sẽ ở trạng thái khóa.
              </Text>
            )}
          </Form>
        )}
      </Space>
    </Modal>
  );
}
