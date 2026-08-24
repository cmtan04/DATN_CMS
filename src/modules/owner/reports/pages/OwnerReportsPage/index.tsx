import { PageHeader } from "@shared/components";
import { useAuth } from "@modules/auth/hooks";
import { getUserOwnerId } from "@modules/auth/utils/role";
import { ReportsDashboard } from "../../components";
import { useOwnerReports } from "../../hooks";
import "./styles.scss";

export function OwnerReportsPage() {
  const { user } = useAuth();
  const ownerId = getUserOwnerId(user);
  const reportsQuery = useOwnerReports(ownerId);

  return (
    <div className="owner-reports-page">
      <PageHeader
        title="Xem báo cáo"
        description="Theo dõi doanh thu, booking, phòng và khách hàng của chủ phòng."
      />
      <ReportsDashboard
        data={reportsQuery.data}
        isLoading={reportsQuery.isLoading}
        isError={reportsQuery.isError}
      />
    </div>
  );
}
