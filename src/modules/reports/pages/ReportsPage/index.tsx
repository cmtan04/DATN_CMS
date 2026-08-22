import { PageHeader } from '@shared/components'
import { useAuth } from '@modules/auth/hooks'
import { getUserHostId, getUserRoleName } from '@modules/auth/utils/role'
import { ReportsDashboard } from '../../components/ReportsDashboard'
import { useReports } from '../../hooks'
import './styles.scss'

export function ReportsPage() {
  const { user } = useAuth()
  const role = getUserRoleName(user?.userRole) ?? 'host'
  const hostId = getUserHostId(user)
  const reportsQuery = useReports(role, hostId)

  return (
    <div className="reports-page">
      <PageHeader
        title="Xem báo cáo"
        description={
          role === 'admin'
            ? 'Theo dõi doanh thu, booking, phòng và khách hàng trên toàn hệ thống.'
            : 'Theo dõi doanh thu, booking, phòng và khách hàng của chủ phòng.'
        }
      />
      <ReportsDashboard
        data={reportsQuery.data}
        isLoading={reportsQuery.isLoading}
        isError={reportsQuery.isError}
      />
    </div>
  )
}
