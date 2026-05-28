import { LockOutlined, MailOutlined } from '@ant-design/icons'
import { App, Button, Card, Form, Input, Typography } from 'antd'
import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import './LoginPage.scss'

interface LoginValues {
  email: string
  password: string
}

export function LoginPage() {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { isAuthenticated, login, user } = useAuth()
  const { message } = App.useApp()
  const navigate = useNavigate()
  const location = useLocation()

  const handleSubmit = async (values: LoginValues) => {
    setIsSubmitting(true)

    try {
      const user = await login(values.email, values.password)
      const fallbackPath = user.role === 'admin' ? '/admin/dashboard' : '/host/dashboard'
      const state = location.state as { from?: string } | null
      const from = state?.from
      message.success('Đăng nhập thành công.')
      navigate(from?.startsWith(`/${user.role}`) ? from : fallbackPath, { replace: true })
    } catch (error) {
      message.error(error instanceof Error ? error.message : 'Không thể đăng nhập.')
    } finally {
      setIsSubmitting(false)
    }
  }

  if (isAuthenticated) {
    return <Navigate to={user?.role === 'admin' ? '/admin/dashboard' : '/host/dashboard'} replace />
  }

  return (
    <main className="login-page">
      <section className="login-page__intro">
        <div className="login-page__mark">B</div>
        <Typography.Title>Booking CMS</Typography.Title>
        <Typography.Paragraph>
          Quản lý vận hành phòng, đặt chỗ, thanh toán và khiếu nại trong một bảng điều khiển tập trung.
        </Typography.Paragraph>
      </section>
      <Card className="login-page__card">
        <Typography.Title level={2}>Đăng nhập</Typography.Title>
        <Typography.Paragraph type="secondary">
          Sử dụng tài khoản quản trị hoặc chủ phòng để tiếp tục.
        </Typography.Paragraph>
        <Form<LoginValues> layout="vertical" onFinish={handleSubmit} requiredMark={false}>
          <Form.Item
            label="Email"
            name="email"
            rules={[
              { required: true, message: 'Vui lòng nhập email.' },
              { type: 'email', message: 'Email không hợp lệ.' },
            ]}
          >
            <Input prefix={<MailOutlined />} placeholder="email@domain.com" />
          </Form.Item>
          <Form.Item
            label="Mật khẩu"
            name="password"
            rules={[{ required: true, message: 'Vui lòng nhập mật khẩu.' }]}
          >
            <Input.Password prefix={<LockOutlined />} placeholder="Nhập mật khẩu" />
          </Form.Item>
          <Button type="primary" htmlType="submit" block loading={isSubmitting}>
            Đăng nhập
          </Button>
        </Form>
      </Card>
    </main>
  )
}
