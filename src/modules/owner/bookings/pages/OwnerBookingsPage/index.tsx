import { Alert, Card } from "antd";
import { PageHeader, DataTable, DataToolbar } from "@shared/components";
import { useAuth } from "@modules/auth/hooks";
import { getUserOwnerId } from "@modules/auth/utils/role";
import { useOwnerBookings } from "../../hooks";
import "./styles.scss";

export function OwnerBookingsPage() {
  const { user } = useAuth();
  const ownerId = getUserOwnerId(user);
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
    </div>
  );
}
