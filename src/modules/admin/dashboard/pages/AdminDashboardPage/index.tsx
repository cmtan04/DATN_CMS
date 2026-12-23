import { PageHeader, ReportPeriodPicker } from "@shared/components";
import { useReportFilter } from "@shared/hooks";
import { DashboardSummary } from "../../components";
import { useAdminDashboard } from "../../hooks";
import "./styles.scss";

export function AdminDashboardPage() {
  const {
    filter: { fromDate, toDate },
    update,
  } = useReportFilter();
  const period = { fromDate, toDate };
  const dashboardQuery = useAdminDashboard(period);

  return (
    <div className="admin-dashboard-page">
      <PageHeader
        title="Dashboard Quản trị"
        description="Tổng quan vận hành và số liệu toàn hệ thống đặt phòng."
      />
      <ReportPeriodPicker {...period} onChange={update} />
      <DashboardSummary
        data={dashboardQuery.data}
        isLoading={dashboardQuery.isLoading}
        isError={dashboardQuery.isError}
      />
    </div>
  );
}
