import { PageHeader } from "@shared/components";
import { ReportsDashboard } from "../../components";
import { useAdminReports } from "../../hooks";
import "./styles.scss";

export function AdminReportsPage() {
  const reportsQuery = useAdminReports();

  return (
    <div className="admin-reports-page">
      <PageHeader
        title="Xem báo cáo"
        description="Theo dõi doanh thu, booking, phòng và khách hàng trên toàn hệ thống."
      />
      <ReportsDashboard
        data={reportsQuery.data}
        isLoading={reportsQuery.isLoading}
        isError={reportsQuery.isError}
      />
    </div>
  );
}
