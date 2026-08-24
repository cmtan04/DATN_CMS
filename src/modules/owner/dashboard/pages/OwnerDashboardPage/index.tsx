import { PageHeader } from "@shared/components";
import { useAuth } from "@modules/auth/hooks";
import { getUserOwnerId } from "@modules/auth/utils/role";
import { DashboardSummary } from "../../components";
import { useOwnerDashboard } from "../../hooks";
import "./styles.scss";

export function OwnerDashboardPage() {
  const { user } = useAuth();
  const ownerId = getUserOwnerId(user);
  const dashboardQuery = useOwnerDashboard(ownerId);

  return (
    <div className="owner-dashboard-page">
      <PageHeader
        title="Dashboard"
        description="Tổng quan phòng, đặt phòng và doanh thu của chủ phòng."
      />
      <DashboardSummary
        data={dashboardQuery.data}
        isLoading={dashboardQuery.isLoading}
        isError={dashboardQuery.isError}
      />
    </div>
  );
}
