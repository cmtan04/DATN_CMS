import { PageHeader } from '../../../shared/components'
import { useAuth } from '../../auth/hooks'
import { getUserHostId, getUserRoleName } from '../../auth/utils/role'
import { useDashboard } from '../../records/hooks'
import { DashboardSummary } from '../components/DashboardSummary'

export function DashboardPage() {
  const { user } = useAuth()
  const role = getUserRoleName(user?.userRole) ?? 'host'
  const hostId = getUserHostId(user)
  const dashboardQuery = useDashboard(role, hostId)

  return (
    <>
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
    </>
  )
}
