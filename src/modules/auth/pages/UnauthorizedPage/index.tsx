import { Button, Result } from 'antd'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks'
import { getUserRoleDashboardPath } from '../../utils/role'
import './styles.scss'

export function UnauthorizedPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const dashboardPath = getUserRoleDashboardPath(user?.userRole) ?? '/login'

  return (
    <div className="unauthorized-page">
      <Result
        status="403"
        title="Không có quyền truy cập"
        subTitle="Tài khoản hiện tại không được phép mở khu vực này."
        extra={
          <Button type="primary" onClick={() => navigate(dashboardPath, { replace: true })}>
            Về dashboard
          </Button>
        }
      />
    </div>
  )
}
