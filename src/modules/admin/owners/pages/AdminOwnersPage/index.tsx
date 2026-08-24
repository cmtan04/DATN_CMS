import { Alert, Card } from "antd";
import { PageHeader, DataTable, DataToolbar } from "@shared/components";
import { useAdminOwnerManagement } from "../../hooks";
import "./styles.scss";

export function AdminOwnersPage() {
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
    ownersQuery,
  } = useAdminOwnerManagement();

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
    </div>
  );
}
