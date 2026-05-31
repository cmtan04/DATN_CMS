import { PageHeader } from '../../../shared/components'
import { useAuth } from '../../auth/hooks'
import { getUserHostId, getUserRoleName } from '../../auth/utils/role'
import { ReportsDashboard } from '../components/ReportsDashboard'
import { useReports } from '../hooks'

export function ReportsPage() {
  const { user } = useAuth()
  const role = getUserRoleName(user?.userRole) ?? 'host'
  const hostId = getUserHostId(user)
  const reportsQuery = useReports(role, hostId)

  return (
    <>
      <PageHeader
        title="Xem bao cao"
        description={
          role === 'admin'
            ? 'Theo doi doanh thu, booking, phong va khach hang tren toan he thong.'
            : 'Theo doi doanh thu, booking, phong va khach hang cua chu phong.'
        }
      />
      <ReportsDashboard
        data={reportsQuery.data}
        isLoading={reportsQuery.isLoading}
        isError={reportsQuery.isError}
      />
    </>
  )
}
