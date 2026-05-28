import { PageHeader } from '../shared/PageHeader'
import { useCurrentAccess } from '../hooks/useCurrentAccess'
import { useDashboard } from '../hooks/useCmsQueries'
import { DashboardSummary } from '../modules/dashboard/DashboardSummary'

export function DashboardPage() {
  const { role, hostId } = useCurrentAccess()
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
