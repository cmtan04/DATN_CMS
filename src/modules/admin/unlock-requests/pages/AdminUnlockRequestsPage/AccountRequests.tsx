import { Typography } from "antd";
import type { ColumnsType } from "antd/es/table";
import { USER_ROLE_LABEL } from "@modules/auth/utils/role";
import { LOCKED_USER_STATUS } from "../../../users/api";
import { useUserStatus } from "../../../users/hooks/useUserStatus";
import { accountRequestsApi, type AccountUnlockRequest } from "../../api";
import { UnlockRequestQueue } from "./UnlockRequestQueue";

const { Text } = Typography;

const nameOf = ({ user }: AccountUnlockRequest) => user.fullName || user.email;

const columns: ColumnsType<AccountUnlockRequest> = [
  {
    title: "Tài khoản",
    key: "user",
    width: 210,
    render: (_, row) => {
      const { fullName, email, phoneNumber, userRole } = row.user;
      return (
        <div className="unlock-requests-page__text">
          <Text strong>{nameOf(row)}</Text>
          {fullName && <div><Text type="secondary">{email}</Text></div>}
          {phoneNumber && (
            <div><Text type="secondary" className="tabular-nums">{phoneNumber}</Text></div>
          )}
          <div><Text type="secondary">{USER_ROLE_LABEL[userRole]}</Text></div>
        </div>
      );
    },
  },
  {
    title: "Lý do khóa",
    key: "lock",
    width: 190,
    render: (_, { user }) => (
      <div className="unlock-requests-page__text">
        {user.status === LOCKED_USER_STATUS
          ? user.lockReason || "Không có lý do được lưu"
          : "Hiện không bị khóa"}
      </div>
    ),
  },
];

export function AccountRequests() {
  const status = useUserStatus();

  return (
    <UnlockRequestQueue
      name="accounts"
      api={accountRequestsApi}
      searchPlaceholder="Tìm họ tên, email..."
      subjectColumns={columns}
      nameOf={nameOf}
      rejectNote="Gửi cho người này qua email. Tài khoản vẫn bị khóa, họ có thể gửi lại."
      confirm={{
        title: "Mở khóa tài khoản",
        contentOf: (row) =>
          `Mở khóa tài khoản của "${nameOf(row)}" và chấp nhận yêu cầu? Người này đăng nhập lại được và nhận email.`,
      }}
      isUnlocking={status.isPending}
      onUnlock={({ user }) => status.mutateAsync({ id: String(user.id), isLocked: false })}
    />
  );
}
