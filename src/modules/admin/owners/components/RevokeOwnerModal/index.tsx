import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert, App, Button, Form, Input, Modal, Space, Spin, Typography } from "antd";
import { Link } from "react-router-dom";
import { useConfirmedAction } from "@shared/hooks";
import { extractApiError, formatCurrency } from "@shared/utils";
import { adminLocationQueryKeys } from "../../../locations/hooks/queryKeys";
import { unlockRequestsKey } from "../../../unlock-requests/api";
import { ownerApi } from "../../api";
import { adminOwnerQueryKeys } from "../../hooks/queryKeys";
import type { OwnerLocationRecord } from "../../hooks/useAdminOwnerQueries";

const { Text } = Typography;

const refresh = [
  adminOwnerQueryKeys.all, // The preview too.
  ["admin-users"],
  adminLocationQueryKeys.all,
  unlockRequestsKey,
];

interface RevokeOwnerModalProps {
  owner: OwnerLocationRecord;
  /** `isGone`: this account is not an owner any more, or may not be. */
  onClose: (isGone: boolean) => void;
  onRevoked: () => void;
}

/** Turns an owner back into a customer, after showing what is in the way. */
export function RevokeOwnerModal({ owner, onClose, onRevoked }: RevokeOwnerModalProps) {
  const { message } = App.useApp();
  const queryClient = useQueryClient();
  const [form] = Form.useForm<{ reason: string }>();

  const preview = useQuery({
    queryKey: adminOwnerQueryKeys.revocation(owner.id),
    queryFn: async () => {
      try {
        return await ownerApi.previewRevocation(owner.id);
      } catch (error) {
        // Someone else may have removed the role: the list is old then.
        void queryClient.invalidateQueries({ queryKey: adminOwnerQueryKeys.lists() });
        throw error;
      }
    },
    staleTime: 0,
    gcTime: 0,
    retry: false,
    networkMode: "always",
  });
  const isFresh = preview.isSuccess && !preview.isFetching;
  const status = (preview.error as { response?: { status?: number } } | null)?.response?.status;
  const isGone = preview.isError && (status === 400 || status === 404);

  const revoke = useConfirmedAction({
    mutationFn: (reason: string) => ownerApi.revokeOwner(owner.id, reason),
    fallback: "Không gỡ được vai trò.",
    refresh,
    onDone: ({ hiddenLocations }) => {
      message.success(
        hiddenLocations > 0
          ? `Đã gỡ vai trò chủ phòng. Đã ẩn ${hiddenLocations} địa điểm.`
          : "Đã gỡ vai trò chủ phòng.",
      );
      onRevoked();
    },
  });
  const pending = revoke.isPending;
  // Until the read after a failed attempt is back, the role may be gone already.
  const close = () => onClose(isGone || (revoke.isError && preview.isFetching));

  const data = preview.isError ? undefined : preview.data;
  const bookingsLink = owner.fullName
    ? `/admin/bookings?search=${encodeURIComponent(owner.fullName)}`
    : "/admin/bookings";

  return (
    <Modal
      open
      centered
      title="Gỡ vai trò chủ phòng"
      closable={!pending}
      keyboard={!pending}
      mask={{ closable: false }}
      onCancel={close}
      footer={[
        <Button key="back" disabled={pending} onClick={close}>
          Quay lại
        </Button>,
        data?.canRevoke === false && (
          <Button key="check" loading={preview.isFetching} onClick={() => void preview.refetch()}>
            Kiểm tra lại
          </Button>
        ),
        data?.canRevoke && (
          <Button
            key="submit"
            danger
            type="primary"
            disabled={!isFresh}
            loading={pending}
            onClick={() => form.submit()}
          >
            Gỡ vai trò
          </Button>
        ),
      ]}
    >
      <Space orientation="vertical" size={14} style={{ width: "100%" }} className="tabular-nums">
        <div>
          <Text strong>{owner.title}</Text>
          {owner.subtitle !== owner.title && (
            <div>
              <Text type="secondary">{owner.subtitle}</Text>
            </div>
          )}
        </div>

        {preview.isError ? (
          <Alert
            type="error"
            showIcon
            title={extractApiError(preview.error, "Không đọc được thông tin trước khi gỡ.")}
            action={
              <Button size="small" loading={preview.isFetching} onClick={() => void preview.refetch()}>
                Thử lại
              </Button>
            }
          />
        ) : !data ? (
          <Spin aria-label="Đang đọc thông tin trước khi gỡ" />
        ) : (
          <>
            {data.canRevoke ? (
              <Alert
                type="warning"
                showIcon
                title={
                  data.activeLocations > 0
                    ? `${data.activeLocations} địa điểm đang bật sẽ bị ẩn.`
                    : "Không có địa điểm nào đang bật."
                }
                description="Người này trở lại là khách hàng và bị đăng xuất khỏi mọi thiết bị. Muốn làm chủ phòng lại, họ phải gửi hồ sơ mới."
              />
            ) : (
              <Alert
                type="error"
                showIcon
                title="Chưa thể gỡ vai trò"
                description={
                  <Space orientation="vertical" size={4}>
                    {data.openBookings > 0 && (
                      <span>
                        {data.openBookings} đơn chưa kết thúc · <Link to={bookingsLink}>Xem đơn</Link>
                      </span>
                    )}
                    {data.processingPayouts.count > 0 && (
                      <span>
                        {data.processingPayouts.count} khoản chi trả đang chuyển (
                        {formatCurrency(data.processingPayouts.amount)}) ·{" "}
                        <Link to="/admin/payouts">Xem chi trả</Link>
                      </span>
                    )}
                    {data.payablePayouts.count > 0 && (
                      <span>
                        {data.payablePayouts.count} khoản chi trả chưa trả (
                        {formatCurrency(data.payablePayouts.amount)}) ·{" "}
                        <Link to="/admin/payouts">Xem chi trả</Link>
                      </span>
                    )}
                  </Space>
                }
              />
            )}
            {data.payoutsWithoutAccount.count > 0 && (
              <Alert
                type="info"
                showIcon
                title={`Còn nợ ${data.payoutsWithoutAccount.count} khoản, tổng ${formatCurrency(data.payoutsWithoutAccount.amount)}, vì chưa có tài khoản nhận tiền. Gỡ vai trò không xóa khoản nợ này.`}
              />
            )}
            {data.canRevoke && (
              <Form
                form={form}
                layout="vertical"
                disabled={pending}
                onFinish={({ reason }) => {
                  if (isFresh && !pending) revoke.mutate(reason.trim());
                }}
              >
                <Form.Item
                  name="reason"
                  label="Lý do"
                  extra="Gửi cho người này."
                  rules={[{ required: true, whitespace: true, message: "Vui lòng nhập lý do." }]}
                >
                  <Input.TextArea rows={3} maxLength={500} showCount />
                </Form.Item>
              </Form>
            )}
          </>
        )}
      </Space>
    </Modal>
  );
}
