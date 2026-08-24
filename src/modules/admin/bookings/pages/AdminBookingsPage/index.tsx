import { Alert, Card } from "antd";
import { PageHeader, DataTable, DataToolbar } from "@shared/components";
import { useAdminBookings } from "../../hooks";
import "./styles.scss";

export function AdminBookingsPage() {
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
  } = useAdminBookings();

  return (
    <div className="admin-bookings-page">
      <PageHeader
        title="Quản lý đặt phòng"
        description="Theo dõi toàn bộ đơn đặt phòng và trạng thái thanh toán trên hệ thống"
      />

      <Card className="admin-bookings-page__card">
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
