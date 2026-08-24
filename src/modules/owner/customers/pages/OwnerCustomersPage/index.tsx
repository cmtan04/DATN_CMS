import { Alert, Card } from "antd";
import { PageHeader, DataTable, DataToolbar } from "@shared/components";
import { useAuth } from "@modules/auth/hooks";
import { getUserOwnerId } from "@modules/auth/utils/role";
import { useOwnerCustomers } from "../../hooks";
import "./styles.scss";

export function OwnerCustomersPage() {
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
    customersQuery,
  } = useOwnerCustomers(ownerId);

  return (
    <div className="owner-customers-page">
      <PageHeader
        title="Quản lý khách hàng"
        description="Danh sách khách hàng đã từng đặt phòng tại cơ sở lưu trú của bạn"
      />

      <Card className="owner-customers-page__card">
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

        {customersQuery.isError ? (
          <Alert
            type="error"
            message="Không thể tải danh sách khách hàng."
            showIcon
          />
        ) : (
          <DataTable
            columns={columns}
            records={customersQuery.data?.data ?? []}
            paginatedMeta={customersQuery.data?.meta}
            isLoading={customersQuery.isLoading}
            onTableChange={handlePaginationChange}
          />
        )}
      </Card>
    </div>
  );
}
