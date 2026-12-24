import { useCallback, useState } from "react";
import {
  Alert,
  Avatar,
  Button,
  Card,
  Descriptions,
  Drawer,
  Space,
  Tag,
  Typography,
} from "antd";
import {
  CheckCircleOutlined,
  CheckOutlined,
  ClockCircleOutlined,
  CloseCircleOutlined,
  CloseOutlined,
  UserDeleteOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";
import { PageHeader, DataTable, DataToolbar } from "@shared/components";
import type { LocationRecord, RecordStatus } from "@shared/types";
import {
  useAdminOwnerManagement,
  type OwnerLocationRecord,
} from "../../hooks";
import { RevokeOwnerModal } from "../../components/RevokeOwnerModal";
import "./styles.scss";

const getInitials = (name: string): string => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

export function AdminOwnersPage() {
  const [selectedOwner, setSelectedOwner] =
    useState<OwnerLocationRecord | null>(null);
  const [revoking, setRevoking] = useState<OwnerLocationRecord | null>(null);

  const handleViewProfile = useCallback((record: LocationRecord) => {
    setSelectedOwner(record as OwnerLocationRecord);
  }, []);

  const {
    toolbarConfig,
    columns,
    keyword,
    filterValues,
    sortBy,
    sortOrder,
    handleSearchChange,
    handleFilterChange,
    handleSortChange,
    handlePaginationChange,
    handleStatusChange,
    isUpdatingOwner,
    ownersQuery,
  } = useAdminOwnerManagement({
    onViewProfile: handleViewProfile,
    onRevoke: setRevoking,
  });

  const handleDrawerStatusAction = (
    owner: OwnerLocationRecord,
    nextStatus: RecordStatus,
  ) => {
    handleStatusChange(owner, nextStatus, (rejectReason) => {
      setSelectedOwner({
        ...owner,
        status: nextStatus,
        canRevoke: nextStatus === "active",
        application: owner.application
          ? {
              ...owner.application,
              rejectReason: rejectReason ?? owner.application.rejectReason,
            }
          : owner.application,
      });
    });
  };

  return (
    <div className="admin-owners-page">
      <PageHeader
        title="Quản lý chủ phòng"
        description="Danh sách tài khoản chủ phòng đăng ký và trạng thái phê duyệt trên toàn hệ thống"
      />

      <Card className="admin-owners-page__card">
        <DataToolbar
          config={toolbarConfig}
          keyword={keyword}
          filterValues={filterValues}
          sortBy={sortBy}
          sortOrder={sortOrder}
          onSearchChange={handleSearchChange}
          onFilterChange={handleFilterChange}
          onSortChange={handleSortChange}
        />

        {ownersQuery.isError ? (
          <Alert
            type="error"
            message="Không thể tải danh sách chủ phòng."
            showIcon
          />
        ) : (
          <DataTable
            columns={columns}
            records={ownersQuery.data?.data ?? []}
            paginatedMeta={ownersQuery.data?.meta}
            isLoading={ownersQuery.isLoading}
            onTableChange={handlePaginationChange}
          />
        )}
      </Card>

      <Drawer
        open={Boolean(selectedOwner)}
        onClose={() => setSelectedOwner(null)}
        title="Hồ sơ chủ phòng"
        width={440}
        extra={
          selectedOwner && selectedOwner.status === "pending" ? (
            <Space size={6}>
              <Button
                type="primary"
                size="small"
                icon={<CheckOutlined />}
                loading={isUpdatingOwner}
                onClick={() =>
                  handleDrawerStatusAction(selectedOwner, "active")
                }
              >
                Duyệt
              </Button>
              <Button
                danger
                size="small"
                icon={<CloseOutlined />}
                loading={isUpdatingOwner}
                onClick={() =>
                  handleDrawerStatusAction(selectedOwner, "rejected")
                }
              >
                Từ chối
              </Button>
            </Space>
          ) : selectedOwner?.canRevoke ? (
            <Button
              danger
              size="small"
              icon={<UserDeleteOutlined />}
              onClick={() => setRevoking(selectedOwner)}
            >
              Gỡ vai trò
            </Button>
          ) : null
        }
      >
        {selectedOwner ? (
          <Space orientation="vertical" size={16} style={{ width: "100%" }}>
            <div className="admin-owners-page__drawer-header">
              <Avatar
                size={48}
                src={selectedOwner.thumbnailUrl}
                className="admin-owners-page__avatar"
              >
                {getInitials(selectedOwner.title)}
              </Avatar>
              <div>
                <Typography.Title level={5} style={{ margin: 0 }}>
                  {selectedOwner.title}
                </Typography.Title>
                <Typography.Text type="secondary">
                  {selectedOwner.subtitle}
                </Typography.Text>
              </div>
            </div>

            <Descriptions column={1} bordered size="small">
              <Descriptions.Item label="Email">
                {selectedOwner.subtitle}
              </Descriptions.Item>
              <Descriptions.Item label="Số điện thoại">
                <span className="tabular-nums">{selectedOwner.owner}</span>
              </Descriptions.Item>
              <Descriptions.Item label="Ngày đăng ký">
                <span className="tabular-nums">
                  {dayjs(selectedOwner.date).format("DD/MM/YYYY HH:mm")}
                </span>
              </Descriptions.Item>
              <Descriptions.Item label="Trạng thái duyệt">
                {selectedOwner.status === "pending" ? (
                  <Tag color="gold" icon={<ClockCircleOutlined />}>
                    Chờ duyệt
                  </Tag>
                ) : selectedOwner.status === "active" ? (
                  <Tag color="green" icon={<CheckCircleOutlined />}>
                    Đã duyệt
                  </Tag>
                ) : (
                  <Tag color="red" icon={<CloseCircleOutlined />}>
                    Đã từ chối
                  </Tag>
                )}
              </Descriptions.Item>
              {selectedOwner.application ? (
                <>
                  <Descriptions.Item label="Tên cơ sở / doanh nghiệp">
                    {selectedOwner.application.businessName}
                  </Descriptions.Item>
                  <Descriptions.Item label="Địa chỉ kinh doanh">
                    {selectedOwner.application.businessAddress}
                  </Descriptions.Item>
                  {selectedOwner.application.description ? (
                    <Descriptions.Item label="Mô tả">
                      {selectedOwner.application.description}
                    </Descriptions.Item>
                  ) : null}
                  {selectedOwner.application.identityDocUrl ? (
                    <Descriptions.Item label="Giấy tờ xác minh">
                      <a
                        href={selectedOwner.application.identityDocUrl}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Xem giấy tờ
                      </a>
                    </Descriptions.Item>
                  ) : null}
                  {selectedOwner.application.rejectReason ? (
                    <Descriptions.Item label="Lý do từ chối">
                      <Typography.Text type="danger">
                        {selectedOwner.application.rejectReason}
                      </Typography.Text>
                    </Descriptions.Item>
                  ) : null}
                </>
              ) : null}
            </Descriptions>
          </Space>
        ) : null}
      </Drawer>

      {revoking ? (
        <RevokeOwnerModal
          owner={revoking}
          onClose={(isGone) => {
            setRevoking(null);
            if (isGone) setSelectedOwner(null);
          }}
          onRevoked={() => {
            setRevoking(null);
            setSelectedOwner(null);
          }}
        />
      ) : null}
    </div>
  );
}
