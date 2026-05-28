import {
  AuditOutlined,
  BankOutlined,
  BellOutlined,
  CalendarOutlined,
  CheckSquareOutlined,
  CreditCardOutlined,
  DashboardOutlined,
  DollarOutlined,
  FileSearchOutlined,
  HomeOutlined,
  LogoutOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  SettingOutlined,
  TeamOutlined,
  UserOutlined,
} from '@ant-design/icons'
import { App, Avatar, Button, Layout, Menu, Space, Typography } from 'antd'
import type { MenuProps } from 'antd'
import type { ReactNode } from 'react'
import { useMemo, useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { useCurrentAccess } from '../hooks/useCurrentAccess'
import type { CmsSection, UserRole } from '../types/cms'
import './CmsLayout.scss'

const { Header, Sider, Content } = Layout

type MenuItem = Required<MenuProps>['items'][number]

const sectionIcons: Record<CmsSection | 'dashboard', ReactNode> = {
  dashboard: <DashboardOutlined />,
  hosts: <BankOutlined />,
  rooms: <HomeOutlined />,
  users: <UserOutlined />,
  bookings: <CheckSquareOutlined />,
  calendar: <CalendarOutlined />,
  customers: <TeamOutlined />,
  revenue: <DollarOutlined />,
  payments: <CreditCardOutlined />,
  refunds: <CreditCardOutlined />,
  payouts: <DollarOutlined />,
  complaints: <FileSearchOutlined />,
  moderation: <CheckSquareOutlined />,
  'audit-logs': <AuditOutlined />,
  settings: <SettingOutlined />,
  notifications: <BellOutlined />,
}

const roleSections: Record<UserRole, Array<{ key: CmsSection | 'dashboard'; label: string }>> = {
  host: [
    { key: 'dashboard', label: 'Dashboard' },
    { key: 'rooms', label: 'Phòng của tôi' },
    { key: 'bookings', label: 'Đặt phòng' },
    { key: 'calendar', label: 'Lịch phòng' },
    { key: 'customers', label: 'Khách hàng' },
    { key: 'revenue', label: 'Doanh thu' },
    { key: 'payouts', label: 'Thanh toán/Payout' },
    { key: 'complaints', label: 'Khiếu nại' },
    { key: 'notifications', label: 'Thông báo' },
  ],
  admin: [
    { key: 'dashboard', label: 'Dashboard' },
    { key: 'hosts', label: 'Chủ phòng' },
    { key: 'rooms', label: 'Phòng' },
    { key: 'users', label: 'Người dùng' },
    { key: 'bookings', label: 'Đặt phòng' },
    { key: 'payments', label: 'Thanh toán' },
    { key: 'refunds', label: 'Hoàn tiền' },
    { key: 'payouts', label: 'Payout' },
    { key: 'complaints', label: 'Khiếu nại' },
    { key: 'moderation', label: 'Kiểm duyệt' },
    { key: 'audit-logs', label: 'Audit log' },
    { key: 'settings', label: 'Cấu hình hệ thống' },
  ],
}

export function CmsLayout() {
  const [collapsed, setCollapsed] = useState(false)
  const { logout } = useAuth()
  const { user, role, isDemoAccess } = useCurrentAccess()
  const navigate = useNavigate()
  const location = useLocation()
  const { modal } = App.useApp()

  const basePath = `/${role}`
  const selectedKey = location.pathname.split('/')[2] || 'dashboard'

  const menuItems = useMemo<MenuItem[]>(
    () =>
      roleSections[role].map((item) => ({
        key: item.key,
        icon: sectionIcons[item.key],
        label: item.label,
      })),
    [role],
  )

  const handleLogout = () => {
    modal.confirm({
      title: 'Đăng xuất khỏi CMS?',
      okText: 'Đăng xuất',
      cancelText: 'Hủy',
      onOk: () => {
        logout()
        navigate('/login', { replace: true })
      },
    })
  }

  return (
    <Layout className="cms-layout">
      <Sider
        collapsible
        collapsed={collapsed}
        trigger={null}
        width={268}
        className="cms-sidebar"
      >
        <div className="cms-sidebar__brand">
          <div className="cms-sidebar__mark">B</div>
          {!collapsed && (
            <div>
              <Typography.Text strong>Booking CMS</Typography.Text>
              <Typography.Text type="secondary">{role === 'admin' ? 'Admin' : 'Chủ phòng'}</Typography.Text>
            </div>
          )}
        </div>
        <Menu
          mode="inline"
          selectedKeys={[selectedKey]}
          items={menuItems}
          onClick={({ key }) => navigate(`${basePath}/${key}`)}
        />
      </Sider>
      <Layout>
        <Header className="cms-header">
          <Button
            type="text"
            icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
            onClick={() => setCollapsed((value) => !value)}
            aria-label="Thu gọn sidebar"
          />
          <Space className="cms-header__account">
            <Avatar icon={<UserOutlined />} />
            <div className="cms-header__profile">
              <Typography.Text strong>
                {user?.name ?? (role === 'admin' ? 'Admin demo' : 'Chủ phòng demo')}
              </Typography.Text>
              <Typography.Text type="secondary">
                {isDemoAccess ? 'Chưa bật xác thực' : user?.email}
              </Typography.Text>
            </div>
            <Button icon={<LogoutOutlined />} onClick={handleLogout}>
              Đăng xuất
            </Button>
          </Space>
        </Header>
        <Content className="cms-content">
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  )
}
