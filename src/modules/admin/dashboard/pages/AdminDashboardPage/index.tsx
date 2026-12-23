import { PageHeader } from "@shared/components";
import { useReportFilter } from "@shared/hooks";
import { AdminReportFilter } from "@modules/admin/reports/components";
import { DashboardSummary } from "../../components";
import { useAdminDashboard } from "../../hooks";
import "./styles.scss";

export function AdminDashboardPage() {
  const {
    filter: { fromDate, toDate, locationTypeId, province },
    update,
  } = useReportFilter();
  const filter = { fromDate, toDate, locationTypeId, province };
  const dashboardQuery = useAdminDashboard(filter);

  return (
    <div className="admin-dashboard-page">
      <PageHeader
        title="Dashboard Quản trị"
        description="Tổng quan vận hành và số liệu toàn hệ thống đặt phòng."
      />
      <AdminReportFilter filter={filter} onChange={update} />
      {(locationTypeId || province) && (
        <p className="admin-dashboard-page__note">
          Số tài khoản và hàng đợi là của toàn hệ thống, không theo loại hình hay tỉnh.
        </p>
      )}
      <DashboardSummary
        data={dashboardQuery.data}
        isLoading={dashboardQuery.isLoading}
        isError={dashboardQuery.isError}
      />
    </div>
  );
}
