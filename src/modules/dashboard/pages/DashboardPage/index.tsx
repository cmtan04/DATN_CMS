import { PageHeader } from '@shared/components'
import { useAuth } from '@modules/auth/hooks'
import { getUserHostId, getUserRoleName } from '@modules/auth/utils/role'
import { useDashboard } from '../../hooks'
import { DashboardSummary } from '../../components/DashboardSummary'
import './styles.scss'

export function DashboardPage() {
  const { user } = useAuth()
  const role = getUserRoleName(user?.userRole) ?? 'host'
  const hostId = getUserHostId(user)
  const dashboardQuery = useDashboard(role, hostId)

  return (
    <div className="dashboard-page">
      <PageHeader
        title="Dashboard"
        description={
          role === 'admin'
            ? 'Tổng quan vận hành toàn hệ thống đặt phòng.'
            : 'Tổng quan phòng, đặt phòng và doanh thu của chủ phòng.'
        }
      />
      <DashboardSummary
        data={dashboardQuery.data}
        isLoading={dashboardQuery.isLoading}
        isError={dashboardQuery.isError}
      />
    </div>
  )
}
