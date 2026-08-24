import { Alert, Card } from "antd";
import { PageHeader, DataTable, DataToolbar } from "@shared/components";
import { useAdminUsers } from "../../hooks";
import "./styles.scss";

export function AdminUsersPage() {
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
    usersQuery,
  } = useAdminUsers();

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
    </div>
  );
}
