import { Layout } from "antd";
import { useState } from "react";
import { Navigate, Outlet } from "react-router-dom";
import {
  AccountSettingsModal,
  getUserRoleName,
  useAuth,
} from "@modules/auth";
import { Header, SideBar } from "@shared/components";
import "./styles.scss";

const { Content } = Layout;

export function CmsLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const { user } = useAuth();
  const role = getUserRoleName(user?.userRole);

  if (!role) {
    return <Navigate to="/unauthorized" replace />;
  }

  return (
    <Layout className="cms-layout">
      <SideBar
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((value) => !value)}
      />
      <Layout className="cms-layout__main">
        <Header onOpenAccountSettings={() => setAccountModalOpen(true)} />
        <Content className="cms-content">
          <div className="cms-content__inner">
            <Outlet />
          </div>
        </Content>
      </Layout>
      <AccountSettingsModal
        open={accountModalOpen}
        onClose={() => setAccountModalOpen(false)}
      />
    </Layout>
  );
}
