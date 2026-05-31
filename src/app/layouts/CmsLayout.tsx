import {
  BankOutlined,
  BarChartOutlined,
  CalendarOutlined,
  DashboardOutlined,
  HomeOutlined,
  LeftOutlined,
  LogoutOutlined,
  RightOutlined,
  TeamOutlined,
  UserOutlined,
} from '@ant-design/icons'
import { App, Avatar, Button, Layout, Menu, Space, Typography } from 'antd'
import type { MenuProps } from 'antd'
import type { ReactNode } from 'react'
import { useMemo, useState } from 'react'
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../modules/auth/hooks'
import { getUserRoleName, type RoleRouteKey } from '../../modules/auth/utils/role'
import type { UserRole } from '../../shared/types'
import './CmsLayout.scss'

const { Header, Sider, Content } = Layout

type MenuItem = Required<MenuProps>['items'][number]

interface RoleMenuItem {
  key: RoleRouteKey
  icon: ReactNode
  label: string
}

const roleMenuItems: Record<UserRole, RoleMenuItem[]> = {
  admin: [
    { key: 'dashboard', icon: <DashboardOutlined />, label: 'Dashboard' },
    { key: 'hosts', icon: <BankOutlined />, label: 'Quan ly chu phong' },
    { key: 'rooms', icon: <HomeOutlined />, label: 'Quan ly phong' },
    { key: 'users', icon: <UserOutlined />, label: 'Quan ly nguoi dung' },
    { key: 'reports', icon: <BarChartOutlined />, label: 'Xem bao cao' },
  ],
  host: [
    { key: 'dashboard', icon: <DashboardOutlined />, label: 'Dashboard' },
    { key: 'rooms', icon: <HomeOutlined />, label: 'Quan ly phong' },
    { key: 'calendar', icon: <CalendarOutlined />, label: 'Xem lich dat phong' },
    { key: 'customers', icon: <TeamOutlined />, label: 'Quan ly khach hang' },
    { key: 'reports', icon: <BarChartOutlined />, label: 'Xem bao cao' },
  ],
}

export function CmsLayout() {
  const [collapsed, setCollapsed] = useState(false)
  const { signOut, user } = useAuth()
  const role = getUserRoleName(user?.userRole)
  const navigate = useNavigate()
  const location = useLocation()
  const { modal } = App.useApp()

  const selectedKey = location.pathname.split('/')[2] || 'dashboard'
  const menuItems = useMemo<MenuItem[]>(
    () =>
      role
        ? roleMenuItems[role].map((item) => ({
            key: item.key,
            icon: item.icon,
            label: item.label,
          }))
        : [],
    [role],
  )

  if (!role) {
    return <Navigate to="/unauthorized" replace />
  }

  const basePath = `/${role}`

  const handleLogout = () => {
    modal.confirm({
      title: 'Dang xuat khoi CMS?',
      okText: 'Dang xuat',
      cancelText: 'Huy',
      onOk: () => {
        signOut()
        navigate('/login', { replace: true })
      },
    })
  }

  return (
    <Layout className="cms-layout">
      <Sider collapsible collapsed={collapsed} trigger={null} width={268} className="cms-sidebar">
        <div className="cms-sidebar__brand">
          <div className="cms-sidebar__mark">B</div>
          {!collapsed && (
            <div>
              <Typography.Text strong>Booking CMS</Typography.Text>
              <Typography.Text type="secondary">{role === 'admin' ? 'Admin' : 'Chu phong'}</Typography.Text>
            </div>
          )}
        </div>
        <Menu
          mode="inline"
          selectedKeys={[selectedKey]}
          items={menuItems}
          onClick={({ key }) => navigate(`${basePath}/${key}`)}
        />
        <Button
          className="cms-sidebar__collapse"
          shape="circle"
          icon={collapsed ? <RightOutlined /> : <LeftOutlined />}
          onClick={() => setCollapsed((value) => !value)}
          aria-label={collapsed ? 'Mo rong sidebar' : 'Thu gon sidebar'}
        />
      </Sider>
      <Layout>
        <Header className="cms-header">
          <Space className="cms-header__account">
            <Avatar icon={<UserOutlined />} />
            <div className="cms-header__profile">
              <Typography.Text strong>
                {user?.fullName ?? (role === 'admin' ? 'Admin' : 'Chu phong')}
              </Typography.Text>
              <Typography.Text type="secondary">{user?.email}</Typography.Text>
            </div>
            <Button icon={<LogoutOutlined />} onClick={handleLogout}>
              Dang xuat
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
