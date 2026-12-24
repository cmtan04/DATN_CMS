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
import { LockOutlined, UnlockOutlined } from "@ant-design/icons";
import dayjs from "dayjs";
import { PageHeader, DataTable, DataToolbar } from "@shared/components";
import type { LocationRecord, RecordStatus } from "@shared/types";
import { statusColor, statusLabel } from "@shared/utils";
import { LockUserModal } from "../../components/LockUserModal";
import { useAdminUsers } from "../../hooks";
import "./styles.scss";

const getInitials = (name: string): string => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

export function AdminUsersPage() {
  const [selectedUser, setSelectedUser] = useState<LocationRecord | null>(null);

  const handleView = useCallback((record: LocationRecord) => {
    setSelectedUser(record);
  }, []);

  const handleStatusUpdated = useCallback(
    (id: string, nextStatus: RecordStatus) => {
      setSelectedUser((prev) =>
        prev?.id === id ? { ...prev, status: nextStatus } : prev,
      );
    },
    [],
  );

  const handleStatusUnknown = useCallback(() => setSelectedUser(null), []);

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
    handleToggleLock,
    isUpdatingUser,
    lockModal,
    usersQuery,
  } = useAdminUsers({
    onView: handleView,
    onStatusUpdated: handleStatusUpdated,
    onStatusUnknown: handleStatusUnknown,
  });

  const isSelectedLocked = selectedUser?.status === "locked";

  return (
    <div className="admin-users-page">
      <PageHeader
        title="Quản lý người dùng"
        description="Danh sách tài khoản khách hàng, người dùng đăng ký trên nền tảng"
      />

      <Card className="admin-users-page__card">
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

        {usersQuery.isError ? (
          <Alert
            type="error"
            message="Không thể tải danh sách người dùng."
            showIcon
          />
        ) : (
          <DataTable
            columns={columns}
            records={usersQuery.data?.data ?? []}
            paginatedMeta={usersQuery.data?.meta}
            isLoading={usersQuery.isLoading}
            onTableChange={handlePaginationChange}
          />
        )}
      </Card>

      <Drawer
        open={Boolean(selectedUser)}
        onClose={() => setSelectedUser(null)}
        title="Thông tin người dùng"
        width={440}
        extra={
          selectedUser ? (
              <Button
                size="small"
                danger={!isSelectedLocked}
                type={isSelectedLocked ? "primary" : "default"}
                disabled={Boolean(selectedUser.statusReadonly)}
                icon={isSelectedLocked ? <UnlockOutlined /> : <LockOutlined />}
                loading={isUpdatingUser}
                onClick={() => handleToggleLock(selectedUser)}
              >
                {isSelectedLocked ? "Mở khóa tài khoản" : "Khóa tài khoản"}
              </Button>
          ) : null
        }
      >
        {selectedUser ? (
          <Space orientation="vertical" size={16} style={{ width: "100%" }}>
            <div className="admin-users-page__drawer-header">
              <Avatar
                size={48}
                src={selectedUser.thumbnailUrl}
                className="admin-users-page__avatar"
              >
                {getInitials(selectedUser.title)}
              </Avatar>
              <div>
                <Typography.Title level={5} style={{ margin: 0 }}>
                  {selectedUser.title}
                </Typography.Title>
                <Typography.Text type="secondary">
                  {selectedUser.subtitle}
                </Typography.Text>
              </div>
            </div>

            <Descriptions column={1} bordered size="small">
              <Descriptions.Item label="Email / SĐT">
                <span className="tabular-nums">{selectedUser.owner || "-"}</span>
              </Descriptions.Item>
              <Descriptions.Item label="Vai trò / Ghi chú">
                {selectedUser.subtitle || "-"}
              </Descriptions.Item>
              <Descriptions.Item label="Ngày tham gia">
                <span className="tabular-nums">
                  {selectedUser.date
                    ? dayjs(selectedUser.date).format("DD/MM/YYYY")
                    : "-"}
                </span>
              </Descriptions.Item>
              <Descriptions.Item label="Trạng thái">
                <Tag color={statusColor[selectedUser.status] || "default"}>
                  {statusLabel[selectedUser.status] || selectedUser.status}
                </Tag>
              </Descriptions.Item>
            </Descriptions>
          </Space>
        ) : null}
      </Drawer>
      {lockModal && <LockUserModal {...lockModal} />}
    </div>
  );
}
