import { PageHeader } from "@shared/components";
import { DashboardSummary } from "../../components";
import { useAdminDashboard } from "../../hooks";
import "./styles.scss";

export function AdminDashboardPage() {
  const dashboardQuery = useAdminDashboard();

  return (
    <div className="admin-dashboard-page">
      <PageHeader
        title="Dashboard Quản trị"
        description="Tổng quan vận hành và số liệu toàn hệ thống đặt phòng."
      />
      <DashboardSummary
        data={dashboardQuery.data}
        isLoading={dashboardQuery.isLoading}
        isError={dashboardQuery.isError}
      />
    </div>
  );
}
