import { LockOutlined, UnlockOutlined } from "@ant-design/icons";
import { Alert, Button, Card, Space } from "antd";
import {
  DataTable,
  DataToolbar,
  LocationDetailDrawer,
  PageHeader,
} from "@shared/components";
import { LockLocationModal } from "../../components/LockLocationModal";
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
    isDetailStale,
    isDetailOutdated,
    lockingRecord,
    setLockingRecord,
    handleCloseLock,
    handleCloseDetail,
    handleToggleStatus,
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
        open={Boolean(selectedRecord)}
        onClose={handleCloseDetail}
        record={selectedRecord}
        notice={
          isDetailOutdated && (
            <Alert
              type="warning"
              showIcon
              title="Địa điểm này không còn trong danh sách đang xem hoặc chưa đọc lại được. Dữ liệu có thể đã cũ."
            />
          )
        }
        actions={
          selectedRecord &&
          (selectedRecord.status === "locked" ? (
            <Space>
              <Button
                size="small"
                danger
                disabled={isDetailStale}
                onClick={() => setLockingRecord(selectedRecord)}
              >
                Hủy đơn sắp tới
              </Button>
              <Button
                size="small"
                type="primary"
                icon={<UnlockOutlined />}
                disabled={isDetailStale}
                onClick={() => handleToggleStatus(selectedRecord)}
              >
                Mở khóa
              </Button>
            </Space>
          ) : (
            <Button
              size="small"
              danger
              icon={<LockOutlined />}
              disabled={isDetailStale}
              onClick={() => handleToggleStatus(selectedRecord)}
            >
              Khóa địa điểm
            </Button>
          ))
        }
      />

      {lockingRecord && (
        <LockLocationModal
          key={lockingRecord.id}
          location={lockingRecord}
          onClose={handleCloseLock}
        />
      )}
    </div>
  );
}
