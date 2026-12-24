import { Typography } from "antd";
import type { ColumnsType } from "antd/es/table";
import { useUnlockLocation } from "../../../locations/hooks/useAdminLocationQueries";
import { locationRequestsApi, type AdminUnlockRequest } from "../../api";
import { RequestedLocationDrawer } from "./RequestedLocationDrawer";
import { UnlockRequestQueue } from "./UnlockRequestQueue";

const { Text } = Typography;

const columns: ColumnsType<AdminUnlockRequest> = [
  {
    title: "Địa điểm",
    key: "location",
    width: 210,
    render: (_, { location }) => (
      <div className="unlock-requests-page__text">
        <Text strong>{location.name}</Text>
        <div>
          <Text type="secondary">
            {location.isLocked
              ? `Lý do khóa: ${location.lockReason || "không có lý do được lưu"}`
              : "Hiện không bị khóa"}
          </Text>
        </div>
      </div>
    ),
  },
  {
    title: "Chủ cơ sở",
    key: "owner",
    width: 190,
    render: (_, { owner }) => (
      <div className="unlock-requests-page__text">
        <div>{owner.fullName || "-"}</div>
        {owner.email && <div><Text type="secondary">{owner.email}</Text></div>}
        {owner.phoneNumber && (
          <div><Text type="secondary" className="tabular-nums">{owner.phoneNumber}</Text></div>
        )}
      </div>
    ),
  },
];

export function LocationRequests() {
  const unlock = useUnlockLocation();

  return (
    <UnlockRequestQueue
      name="list"
      api={locationRequestsApi}
      searchPlaceholder="Tìm địa điểm, chủ cơ sở..."
      subjectColumns={columns}
      nameOf={({ location }) => location.name}
      rejectNote="Gửi cho Chủ cơ sở. Địa điểm vẫn bị khóa, họ có thể sửa rồi gửi lại."
      confirm={{
        title: "Mở khóa địa điểm",
        contentOf: ({ location }) =>
          `Mở khóa "${location.name}" và chấp nhận yêu cầu? Địa điểm vẫn ẩn cho tới khi chủ cơ sở bật hoạt động lại.`,
      }}
      isUnlocking={unlock.isPending}
      onUnlock={({ location }) => unlock.mutateAsync(String(location.id))}
      details={{
        label: "Xem địa điểm",
        render: (request, actions, onClose) => (
          <RequestedLocationDrawer
            key={request.id}
            request={request}
            actions={actions}
            onClose={onClose}
          />
        ),
      }}
    />
  );
}
