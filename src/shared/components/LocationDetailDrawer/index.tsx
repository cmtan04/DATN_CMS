import {
  CalendarOutlined,
  DollarCircleOutlined,
  EnvironmentOutlined,
  HomeOutlined,
  InfoCircleOutlined,
  PauseCircleOutlined,
  PlayCircleOutlined,
  UserOutlined,
} from "@ant-design/icons";
import type { LocationRecord } from "@shared/types";
import { formatCurrency, nightlyPriceOf, statusColor, statusLabel } from "@shared/utils";
import { Button, Descriptions, Divider, Drawer, Image, Space, Tag, Typography } from "antd";
import dayjs from "dayjs";
import React from "react";
import "./styles.scss";

export interface LocationDetailDrawerProps {
  open: boolean;
  onClose: () => void;
  record?: LocationRecord | null;
  onToggleStatus?: (record: LocationRecord) => void;
  isUpdating?: boolean;
  /** Replaces the button that pauses or resumes the location. */
  actions?: React.ReactNode;
  notice?: React.ReactNode;
  /** Replaces the cover image. */
  media?: React.ReactNode;
  /** Added below the details. */
  children?: React.ReactNode;
}

export const LocationDetailDrawer: React.FC<LocationDetailDrawerProps> = ({
  open,
  onClose,
  record,
  onToggleStatus,
  isUpdating = false,
  actions,
  notice,
  media,
  children,
}) => {
  if (!record) return null;

  const nightlyPrice = nightlyPriceOf(record);
  const headlinePrice = nightlyPrice || record.hourlyPrice;

  const isActive = record.status === "active";

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={
        <div className="location-detail-drawer__header">
          <Typography.Title level={5} className="location-detail-drawer__title">
            Chi tiết địa điểm
          </Typography.Title>
          <Tag color={statusColor[record.status] || "default"}>
            {statusLabel[record.status] || record.status}
          </Tag>
        </div>
      }
      width={520}
      className="location-detail-drawer"
      destroyOnClose
      extra={
        actions ?? (onToggleStatus ? (
          <Button
            type={isActive ? "default" : "primary"}
            size="small"
            icon={isActive ? <PauseCircleOutlined /> : <PlayCircleOutlined />}
            loading={isUpdating}
            onClick={() => onToggleStatus(record)}
          >
            {isActive ? "Tạm ngưng" : "Kích hoạt"}
          </Button>
        ) : null)
      }
      footer={
        <div className="location-detail-drawer__footer">
          <Typography.Text type="secondary" className="location-detail-drawer__footer-id">
            Mã định danh: #{record.id}
          </Typography.Text>
          <Button onClick={onClose}>Đóng</Button>
        </div>
      }
    >
      <div className="location-detail-drawer__body">
        {notice}
        {/* Media Preview */}
        {media || (record.thumbnailUrl ? (
          <div className="location-detail-drawer__media">
            <Image
              src={record.thumbnailUrl}
              alt={record.title}
              width="100%"
              className="location-detail-drawer__cover-image"
            />
          </div>
        ) : (
          <div className="location-detail-drawer__media-placeholder">
            <HomeOutlined className="location-detail-drawer__placeholder-icon" />
            <Typography.Text type="secondary">Chưa có hình ảnh minh họa</Typography.Text>
          </div>
        ))}

        <div className="location-detail-drawer__headline">
          <Typography.Title level={4} className="location-detail-drawer__name">
            {record.title}
          </Typography.Title>
          {record.subtitle && (
            <Typography.Text type="secondary" className="location-detail-drawer__subtitle">
              <EnvironmentOutlined /> {record.subtitle}
            </Typography.Text>
          )}
        </div>

        <Divider className="location-detail-drawer__divider" />

        {/* Highlight Stats */}
        <div className="location-detail-drawer__stats-grid">
          <div className="location-detail-drawer__stat-card">
            <div className="location-detail-drawer__stat-icon location-detail-drawer__stat-icon--price">
              <DollarCircleOutlined />
            </div>
            <div className="location-detail-drawer__stat-content">
              <Typography.Text type="secondary" className="location-detail-drawer__stat-label">
                Giá thuê / {!nightlyPrice && record.hourlyPrice ? "giờ" : "đêm"}
              </Typography.Text>
              <Typography.Text strong className="location-detail-drawer__stat-value">
                {headlinePrice ? formatCurrency(headlinePrice) : "Chưa đặt giá"}
              </Typography.Text>
            </div>
          </div>

          <div className="location-detail-drawer__stat-card">
            <div className="location-detail-drawer__stat-icon location-detail-drawer__stat-icon--owner">
              <UserOutlined />
            </div>
            <div className="location-detail-drawer__stat-content">
              <Typography.Text type="secondary" className="location-detail-drawer__stat-label">
                Chủ sở hữu / Phụ trách
              </Typography.Text>
              <Typography.Text strong className="location-detail-drawer__stat-value">
                {record.owner || "Chưa có thông tin"}
              </Typography.Text>
            </div>
          </div>
        </div>

        <Divider className="location-detail-drawer__divider" />

        {/* Detailed Descriptions */}
        <Descriptions
          title={
            <Space>
              <InfoCircleOutlined />
              <span>Thông tin chi tiết</span>
            </Space>
          }
          column={1}
          bordered
          size="small"
          className="location-detail-drawer__descriptions"
        >
          <Descriptions.Item label="Tên địa điểm">{record.title}</Descriptions.Item>
          <Descriptions.Item label="Phân loại / Vị trí">
            {record.subtitle || "Không có thông tin"}
          </Descriptions.Item>
          <Descriptions.Item label="Chủ phòng">
            {record.owner || "Chưa cập nhật"}
          </Descriptions.Item>
          <Descriptions.Item label="Mức giá mặc định">{record.amount ? formatCurrency(record.amount) : "-"}</Descriptions.Item>
          <Descriptions.Item label="Đơn giá theo giờ">
            {record.hourlyPrice ? `${formatCurrency(record.hourlyPrice)} / giờ` : "Chưa cấu hình"}
          </Descriptions.Item>
          <Descriptions.Item label="Giá theo đêm">
            {record.nightlyPrice
              ? `${formatCurrency(record.nightlyPrice)} / đêm`
              : record.hourlyPrice || !record.amount
                ? "Chưa cấu hình"
                : `${formatCurrency(record.amount)} / đêm (mặc định)`}
          </Descriptions.Item>
          <Descriptions.Item label="Số giờ tối thiểu">
            {record.minHours ? `${record.minHours} giờ` : "1 giờ"}
          </Descriptions.Item>
          <Descriptions.Item label="Thời gian đệm dọn phòng">
            {record.bufferMinutes !== undefined ? `${record.bufferMinutes} phút` : "0 phút"}
          </Descriptions.Item>
          <Descriptions.Item label="Trạng thái">
            <Tag color={statusColor[record.status] || "default"}>
              {statusLabel[record.status] || record.status}
            </Tag>
          </Descriptions.Item>
          <Descriptions.Item label="Ngày tạo">
            <Space>
              <CalendarOutlined />
              <span>{record.date ? dayjs(record.date).format("DD/MM/YYYY HH:mm:ss") : "-"}</span>
            </Space>
          </Descriptions.Item>
        </Descriptions>
        {children}
      </div>
    </Drawer>
  );
};
