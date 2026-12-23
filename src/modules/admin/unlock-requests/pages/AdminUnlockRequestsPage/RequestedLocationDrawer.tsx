import { useQuery } from "@tanstack/react-query";
import { Alert, Button, Descriptions, Drawer, Image, Spin } from "antd";
import type { ReactNode } from "react";
import { LocationDetailDrawer } from "@shared/components";
import { extractApiError, formatCurrency } from "@shared/utils";
import { locationApi } from "../../../locations/api";
import { mapLocationToRecord } from "../../../locations/hooks/useAdminLocationQueries";
import { unlockRequestsKey, type AdminUnlockRequest } from "../../api";

interface RequestedLocationDrawerProps {
  request: AdminUnlockRequest;
  actions: ReactNode;
  onClose: () => void;
}

/** The location as it is now, for deciding on the request. */
export function RequestedLocationDrawer({
  request,
  actions,
  onClose,
}: RequestedLocationDrawerProps) {
  const { id } = request.location;
  const detail = useQuery({
    queryKey: [...unlockRequestsKey, "location", id],
    queryFn: () => locationApi.getLocation(id),
    staleTime: 0,
    // Opened again, it must not start from what was there before.
    gcTime: 0,
  });
  const readError = detail.isError && (
    <Alert
      type="error"
      showIcon
      title={extractApiError(detail.error, "Không đọc được địa điểm.")}
      action={
        <Button size="small" loading={detail.isFetching} onClick={() => void detail.refetch()}>
          Thử lại
        </Button>
      }
    />
  );

  if (!detail.data) {
    return (
      <Drawer open title={request.location.name} width={520} onClose={onClose}>
        {readError || <Spin aria-label="Đang đọc địa điểm" />}
      </Drawer>
    );
  }

  const { media, services, description, address } = detail.data;
  return (
    <LocationDetailDrawer
      open
      onClose={onClose}
      record={{
        ...mapLocationToRecord({ ...detail.data, thumbnailMedia: null }),
        owner: request.owner.fullName || request.owner.email || "-",
      }}
      // Decided only from the location as it is now.
      actions={detail.fetchStatus === "idle" && !detail.isError && actions}
      notice={
        <>
          {readError}
          <Alert
            type="info"
            showIcon
            title="Lời nhắn của chủ cơ sở"
            description={<div className="unlock-requests-page__text">{request.message}</div>}
          />
        </>
      }
      media={
        media.length > 0 && (
          <div className="unlock-requests-page__media">
            <Image.PreviewGroup>
              {media.map(({ id: key, type, url }, index) =>
                type === "video" ? (
                  <video key={key} src={url} controls preload="metadata" aria-label="Video địa điểm" />
                ) : (
                  <Image key={key} src={url} alt={`Ảnh ${index + 1}`} />
                ),
              )}
            </Image.PreviewGroup>
          </div>
        )
      }
    >
      <Descriptions column={1} bordered size="small" title="Nội dung cần xem">
        {detail.data.isLocked && (
          <Descriptions.Item label="Lý do khóa">
            <div className="unlock-requests-page__text">
              {detail.data.lockReason || "Không có lý do được lưu"}
            </div>
          </Descriptions.Item>
        )}
        <Descriptions.Item label="Mô tả">
          <div className="unlock-requests-page__text">{description || "Chưa có"}</div>
        </Descriptions.Item>
        <Descriptions.Item label="Địa chỉ">{address?.fullAddress || "Chưa có"}</Descriptions.Item>
        <Descriptions.Item label="Dịch vụ">
          {services
            .map(({ name, isFree, price, isActive }) =>
              [
                name,
                isFree || !price ? "" : ` ${formatCurrency(price)}`,
                isActive ? "" : " (đang tắt)",
              ].join(""),
            )
            .join(", ") || "Không có"}
        </Descriptions.Item>
      </Descriptions>
    </LocationDetailDrawer>
  );
}
