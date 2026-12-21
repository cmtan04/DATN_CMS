import { useState } from "react";
import { Alert, Button, Card } from "antd";
import { QrcodeOutlined } from "@ant-design/icons";
import { PageHeader, DataTable, DataToolbar } from "@shared/components";
import { useAuth } from "@modules/auth/hooks";
import { getUserOwnerId } from "@modules/auth/utils/role";
import { useOwnerBookings } from "../../hooks";
import { QrCheckInOutModal } from "../../components/QrCheckInOutModal";
import "./styles.scss";

export function OwnerBookingsPage() {
  const { user } = useAuth();
  const ownerId = getUserOwnerId(user);
  const [qrModalOpen, setQrModalOpen] = useState(false);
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
    bookingsQuery,
  } = useOwnerBookings(ownerId);

  return (
    <div className="owner-bookings-page">
      <PageHeader
        title="Quản lý đặt phòng"
        description="Danh sách các đơn đặt phòng tại các cơ sở lưu trú của bạn"
      />

      <Card className="owner-bookings-page__card">
        <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 12 }}>
          <Button
            type="primary"
            icon={<QrcodeOutlined />}
            onClick={() => setQrModalOpen(true)}
          >
            Quét QR Check-in / Check-out
          </Button>
        </div>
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

        {bookingsQuery.isError ? (
          <Alert
            type="error"
            message="Không thể tải danh sách đặt phòng."
            showIcon
          />
        ) : (
          <DataTable
            columns={columns}
            records={bookingsQuery.data?.data ?? []}
            paginatedMeta={bookingsQuery.data?.meta}
            isLoading={bookingsQuery.isLoading}
            onTableChange={handlePaginationChange}
          />
        )}
      </Card>
      <QrCheckInOutModal
        open={qrModalOpen}
        onClose={() => setQrModalOpen(false)}
        onSuccess={() => void bookingsQuery.refetch()}
      />
    </div>
  );
}
