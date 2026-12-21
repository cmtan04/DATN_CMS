import { LogoutOutlined, UserOutlined } from "@ant-design/icons";
import {
  App,
  Avatar,
  Breadcrumb,
  Button,
  Layout,
  Tooltip,
} from "antd";
import { useMemo } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth, getUserRoleName } from "@modules/auth";
import { NotificationBell } from "@modules/notifications";
import { roleMenuItems } from "../../constants/menuConfig";
import { getUserAvatarUrl, getUserDisplayName } from "../../utils";
import { ThemeToggle } from "../ThemeToggle";
import "./styles.scss";

const { Header: AntHeader } = Layout;

export interface HeaderProps {
  onOpenAccountSettings?: () => void;
}

export function Header({ onOpenAccountSettings }: HeaderProps) {
  const { signOut, user } = useAuth();
  const role = getUserRoleName(user?.userRole);
  const navigate = useNavigate();
  const location = useLocation();
  const { modal } = App.useApp();

  const currentSection = useMemo(() => {
    const key = location.pathname.split("/")[2] || "dashboard";
    const items = role ? roleMenuItems[role] : [];
    return items.find((item) => item.key === key)?.label ?? "Tổng quan";
  }, [location.pathname, role]);

  const roleLabel = role === "admin" ? "Quản trị viên" : "Chủ cơ sở";
  const userDisplayName = getUserDisplayName(user, roleLabel);
  const userAvatarUrl = getUserAvatarUrl(user);

  const handleLogout = () => {
    modal.confirm({
      title: "Đăng xuất khỏi CMS?",
      okText: "Đăng xuất",
      cancelText: "Hủy",
      onOk: async () => {
        await signOut();
        navigate("/login", { replace: true });
      },
    });
  };

  return (
    <AntHeader className="cms-header">
      <div className="cms-header__left">
        <Breadcrumb
          className="cms-header__breadcrumb"
          items={[
            {
              title: (
                <span className="cms-header__breadcrumb-root">StayHub</span>
              ),
            },
            {
              title: (
                <span className="cms-header__breadcrumb-role">
                  {role === "admin" ? "Quản trị" : "Chủ cơ sở"}
                </span>
              ),
            },
            {
              title: (
                <span className="cms-header__breadcrumb-current">
                  {currentSection}
                </span>
              ),
            },
          ]}
        />
        <span
          className={`cms-header__role-pill cms-header__role-pill--${
            role === "admin" ? "admin" : "owner"
          }`}
        >
          {roleLabel}
        </span>
      </div>

      <div className="cms-header__right">
        <ThemeToggle className="cms-header__icon-btn" tooltipPlacement="bottom" />

        <NotificationBell
          userId={user?.id}
          isAdmin={role === "admin"}
          className="cms-header__icon-btn"
        />

        <span className="cms-header__divider" aria-hidden="true" />

        <button
          type="button"
          className="cms-header__user-trigger"
          onClick={onOpenAccountSettings}
          aria-label="Tài khoản cá nhân"
        >
          <Avatar
            size={32}
            src={userAvatarUrl}
            icon={<UserOutlined />}
            className="cms-header__avatar"
          />
          <span className="cms-header__user-meta">
            <span className="cms-header__user-name">{userDisplayName}</span>
            <span className="cms-header__user-email">
              {user?.email ?? roleLabel}
            </span>
          </span>
        </button>

        <Tooltip title="Đăng xuất" placement="bottom">
          <Button
            className="cms-header__icon-btn cms-header__logout-btn"
            shape="circle"
            icon={<LogoutOutlined />}
            onClick={handleLogout}
            aria-label="Đăng xuất"
          />
        </Tooltip>
      </div>
    </AntHeader>
  );
}
