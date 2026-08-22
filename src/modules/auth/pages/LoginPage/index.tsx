import { LockOutlined, MailOutlined } from '@ant-design/icons'
import { App as AntdApp, Alert, Button, Card, Checkbox, Form, Input, Typography } from 'antd'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks'
import type { LoginRequest } from '../../types'
import {
  getUserRoleDashboardPath,
  getUserRoleName,
  isPathAllowedForUserRole,
} from '../../utils/role'
import './styles.scss'

type SignInLocationState = {
  from?: {
    pathname?: string
    search?: string
    hash?: string
  }
}

export function LoginPage() {
  const [form] = Form.useForm<LoginRequest>()
  const navigate = useNavigate()
  const location = useLocation()
  const { message } = AntdApp.useApp()
  const { isSigningIn, signIn, authError, clearError } = useAuth()
  const locationState = location.state as SignInLocationState | null

  const handleSubmit = async (values: LoginRequest) => {
    try {
      const response = await signIn(values)
      const user = response.user
      const userRole = user?.userRole
      const roleName = getUserRoleName(userRole)

      if (!roleName) {
        message.warning('Tài khoản của bạn không có quyền truy cập vào CMS.')
        navigate('/unauthorized', { replace: true })
        return
      }

      message.success('Đăng nhập thành công.')

      const requestedPath = locationState?.from?.pathname
        ? `${locationState.from.pathname}${locationState.from.search ?? ''}${
            locationState.from.hash ?? ''
          }`
        : null

      const redirectPath =
        requestedPath && isPathAllowedForUserRole(requestedPath, userRole)
          ? requestedPath
          : getUserRoleDashboardPath(userRole) ?? '/unauthorized'

      navigate(redirectPath, { replace: true })
    } catch {
      // Error message is displayed via authError and Alert component
    }
  }

  return (
    <main className="login-page">
      <section className="login-page__intro">
        <div className="login-page__mark">B</div>
        <Typography.Title>Booking CMS</Typography.Title>
        <Typography.Paragraph>
          Quản lý vận hành phòng, đặt chỗ, doanh thu và báo cáo trong một bảng
          điều khiển tập trung.
        </Typography.Paragraph>
      </section>
      <Card className="login-page__card">
        <Typography.Title level={2}>Đăng nhập</Typography.Title>
        <Typography.Paragraph type="secondary">
          Sử dụng tài khoản quản trị (Admin) hoặc chủ phòng (Host) để tiếp tục.
        </Typography.Paragraph>

        {authError && (
          <Alert
            message={authError}
            type="error"
            showIcon
            closable
            onClose={clearError}
            style={{ marginBottom: 16 }}
          />
        )}

        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
          requiredMark={false}
          initialValues={{ rememberMe: true }}
        >
          <Form.Item
            label="Email"
            name="email"
            rules={[
              { required: true, message: 'Vui lòng nhập email.' },
              { type: 'email', message: 'Email không hợp lệ.' },
            ]}
          >
            <Input
              prefix={<MailOutlined />}
              placeholder="admin@domain.com"
              onChange={clearError}
              autoComplete="email"
            />
          </Form.Item>
          <Form.Item
            label="Mật khẩu"
            name="password"
            rules={[{ required: true, message: 'Vui lòng nhập mật khẩu.' }]}
          >
            <Input.Password
              prefix={<LockOutlined />}
              placeholder="Nhập mật khẩu"
              onChange={clearError}
              autoComplete="current-password"
            />
          </Form.Item>
          <Form.Item name="rememberMe" valuePropName="checked">
            <Checkbox>Ghi nhớ đăng nhập</Checkbox>
          </Form.Item>
          <Button
            type="primary"
            htmlType="submit"
            block
            loading={isSigningIn}
          >
            Đăng nhập
          </Button>
        </Form>
      </Card>
    </main>
  )
}
