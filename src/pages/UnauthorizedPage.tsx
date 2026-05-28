import { Button, Result } from 'antd'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

export function UnauthorizedPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const dashboardPath = user?.role === 'admin' ? '/admin/dashboard' : '/host/dashboard'

  return (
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
  )
}
