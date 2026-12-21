import {
  BellOutlined,
  LogoutOutlined,
  UserOutlined,
} from "@ant-design/icons";
import {
  App,
  Avatar,
  Badge,
  Breadcrumb,
  Button,
  Empty,
  Layout,
  List,
  Popover,
  Space,
  Tooltip,
  Typography,
} from "antd";
import { useMemo } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth, getUserRoleName } from "@modules/auth";
import {
  useMarkNotificationRead,
  useNotifications,
} from "@modules/notifications";
import { roleMenuItems } from "../../constants/menuConfig";
import type { NotificationItem } from "@shared/types";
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

  const notificationsQuery = useNotifications();
  const markNotificationRead = useMarkNotificationRead();
  const notifications = notificationsQuery.data ?? [];
  const unreadCount = notifications.filter(
    (item: NotificationItem) => !item.isRead,
  ).length;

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

  const handleNotificationClick = (notificationId: number, text: string) => {
    markNotificationRead.mutate(notificationId);

    if (role === "admin" && text.toLowerCase().includes("chu phong")) {
      navigate("/admin/owners");
    }
  };

  const notificationContent = (
    <div className="cms-header__notifications">
      <div className="cms-header__notifications-header">
        <Typography.Text strong>Thông báo</Typography.Text>
        {unreadCount > 0 && (
          <Badge
            count={unreadCount}
            size="small"
            style={{ backgroundColor: "var(--cms-accent)" }}
          />
        )}
      </div>
      {notifications.length ? (
        <List
          dataSource={notifications}
          renderItem={(item: NotificationItem) => (
            <List.Item
              className={
                item.isRead ? undefined : "cms-header__notification--unread"
              }
              onClick={() =>
                handleNotificationClick(
                  item.id,
                  `${item.title} ${item.message}`,
                )
              }
            >
              <List.Item.Meta
                title={item.title}
                description={
                  <Space orientation="vertical" size={2}>
                    <Typography.Text>{item.message}</Typography.Text>
                    <Typography.Text type="secondary">
                      {new Date(item.createdAt).toLocaleString("vi-VN")}
                    </Typography.Text>
                  </Space>
                }
              />
            </List.Item>
          )}
        />
      ) : (
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description="Chưa có thông báo."
        />
      )}
    </div>
  );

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

        <Popover
          content={notificationContent}
          trigger="click"
          placement="bottomRight"
          overlayClassName="cms-header__popover"
        >
          <Tooltip title="Thông báo" placement="bottom">
            <Button
              className="cms-header__icon-btn"
              shape="circle"
              icon={
                <Badge count={unreadCount} size="small">
                  <BellOutlined />
                </Badge>
              }
              aria-label="Thông báo"
            />
          </Tooltip>
        </Popover>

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
