import { Alert, Card } from "antd";
import {
  DataTable,
  DataToolbar,
  LocationDetailDrawer,
  PageHeader,
} from "@shared/components";
import { useAdminLocations } from "../../hooks";
import "./styles.scss";

export function AdminLocationsPage() {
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
    locationsQuery,
    selectedRecord,
    isDetailOpen,
    handleCloseDetail,
    handleToggleStatus,
    isUpdatingStatus,
  } = useAdminLocations();

  return (
    <div className="admin-locations-page">
      <PageHeader
        title="Quản lý địa điểm"
        description="Xem xét, quản lý và kiểm duyệt tất cả địa điểm trên toàn sàn"
      />

      <Card className="admin-locations-page__card">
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

        {locationsQuery.isError ? (
          <Alert
            type="error"
            message="Không thể tải danh sách địa điểm."
            showIcon
          />
        ) : (
          <DataTable
            columns={columns}
            records={locationsQuery.data?.data ?? []}
            paginatedMeta={locationsQuery.data?.meta}
            isLoading={locationsQuery.isLoading}
            onTableChange={handlePaginationChange}
          />
        )}
      </Card>

      <LocationDetailDrawer
        open={isDetailOpen}
        onClose={handleCloseDetail}
        record={selectedRecord}
        onToggleStatus={handleToggleStatus}
        isUpdating={isUpdatingStatus}
      />
    </div>
  );
}
