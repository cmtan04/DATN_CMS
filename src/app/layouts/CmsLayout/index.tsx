import { Layout } from 'antd'
import { useState } from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import { useAuth, getUserRoleName } from '@modules/auth'
import { SideBar } from '@shared/components'
import './styles.scss'

const { Content } = Layout

export function CmsLayout() {
  const [collapsed, setCollapsed] = useState(false)
  const { user } = useAuth()
  const role = getUserRoleName(user?.userRole)

  if (!role) {
    return <Navigate to="/unauthorized" replace />
  }

  return (
    <Layout className="cms-layout">
      <SideBar
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((value) => !value)}
      />
      <Layout>
        <Content className="cms-content">
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  )
}
