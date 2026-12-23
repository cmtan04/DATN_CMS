import { Alert, Button, Card } from "antd";
import { PlusOutlined } from "@ant-design/icons";
import {
  DataTable,
  DataToolbar,
  LocationDetailDrawer,
  PageHeader,
} from "@shared/components";
import { CreateLocationModal, UnlockRequestPanel } from "../../components";
import { useLocationManagement } from "../../hooks";
import "./styles.scss";

export function OwnerLocationsPage() {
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
    isCreateModalOpen,
    openCreateModal,
    closeCreateModal,
    editingRecord,
    isEditModalOpen,
    handleCloseEdit,
    selectedRecord,
    isDetailOpen,
    handleCloseDetail,
    handleToggleStatus,
    isUpdatingStatus,
  } = useLocationManagement();

  return (
    <div className="owner-locations-page">
      <PageHeader
        title="Quản lý địa điểm"
        description="Danh sách các địa điểm phòng / căn hộ thuộc quyền quản lý của bạn"
        extra={
          <Button type="primary" icon={<PlusOutlined />} onClick={openCreateModal}>
            Thêm địa điểm
          </Button>
        }
      />

      <Card className="owner-locations-page__card">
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

      <CreateLocationModal
        open={isCreateModalOpen || isEditModalOpen}
        record={editingRecord}
        onClose={isEditModalOpen ? handleCloseEdit : closeCreateModal}
      />

      <LocationDetailDrawer
        open={isDetailOpen}
        onClose={handleCloseDetail}
        record={selectedRecord}
        notice={
          selectedRecord?.status === "locked" && (
            <UnlockRequestPanel key={selectedRecord.id} locationId={selectedRecord.id} />
          )
        }
        onToggleStatus={
          selectedRecord?.status === "locked" ? undefined : handleToggleStatus
        }
        isUpdating={isUpdatingStatus}
      />
    </div>
  );
}
