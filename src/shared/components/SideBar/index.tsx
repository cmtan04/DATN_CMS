import { LeftOutlined } from "@ant-design/icons";
import { Button, Layout, Menu, Typography } from "antd";
import type { MenuProps } from "antd";
import { useMemo } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth, getUserRoleName } from "@modules/auth";
import { roleMenuItems } from "../../constants/menuConfig";
import "./styles.scss";

const { Sider } = Layout;

type MenuItem = Required<MenuProps>["items"][number];

export interface SideBarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
}

export function SideBar({ collapsed, onToggleCollapse }: SideBarProps) {
  const { user } = useAuth();
  const role = getUserRoleName(user?.userRole);
  const navigate = useNavigate();
  const location = useLocation();

  const selectedKey = location.pathname.split("/")[2] || "dashboard";
  const basePath = role ? `/${role}` : "";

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
  );

  return (
    <Sider
      collapsible
      collapsed={collapsed}
      collapsedWidth={72}
      trigger={null}
      width={252}
      className="cms-sidebar"
    >
      <div
        className={`cms-sidebar__brand ${collapsed ? "cms-sidebar__brand--collapsed" : ""}`}
      >
        <div className="cms-sidebar__mark">S</div>
        <div
          className={`cms-sidebar__brand-info ${
            collapsed ? "cms-sidebar__brand-info--collapsed" : ""
          }`}
        >
          <Typography.Text strong className="cms-sidebar__brand-title">
            StayHub CMS
          </Typography.Text>
          <Typography.Text
            type="secondary"
            className="cms-sidebar__brand-subtitle"
          >
            {role === "admin" ? "Admin Console" : "Owner Portal"}
          </Typography.Text>
        </div>
      </div>

      <div className="cms-sidebar__menu-wrapper">
        {!collapsed && (
          <div className="cms-sidebar__section-label">
            {role === "admin" ? "Quản trị hệ thống" : "Vận hành cơ sở"}
          </div>
        )}
        <Menu
          mode="inline"
          selectedKeys={[selectedKey]}
          items={menuItems}
          onClick={({ key }) => navigate(`${basePath}/${key}`)}
        />
      </div>

      <Button
        className="cms-sidebar__collapse"
        shape="circle"
        icon={
          <LeftOutlined
            className={`cms-sidebar__collapse-icon ${
              collapsed ? "cms-sidebar__collapse-icon--collapsed" : ""
            }`}
          />
        }
        onClick={onToggleCollapse}
        aria-label={collapsed ? "Mở rộng sidebar" : "Thu gọn sidebar"}
      />

      <div
        className={`cms-sidebar__footer ${collapsed ? "cms-sidebar__footer--collapsed" : ""}`}
      >
        {!collapsed ? (
          <div className="cms-sidebar__footer-meta">
            <span className="cms-sidebar__status-dot" aria-hidden="true" />
            <span className="cms-sidebar__version">StayHub CMS · v1.0</span>
          </div>
        ) : (
          <span
            className="cms-sidebar__status-dot"
            title="StayHub CMS · v1.0"
            aria-label="StayHub CMS v1.0"
          />
        )}
      </div>
    </Sider>
  );
}
