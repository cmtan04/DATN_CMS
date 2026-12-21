import {
  BellOutlined,
  LeftOutlined,
  LogoutOutlined,
  UserOutlined,
} from "@ant-design/icons";
import {
  App,
  Avatar,
  Badge,
  Button,
  Empty,
  Layout,
  List,
  Menu,
  Popover,
  Space,
  Tooltip,
  Typography,
} from "antd";
import type { MenuProps } from "antd";
import { useMemo } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth, getUserRoleName } from "@modules/auth";
import {
  useMarkNotificationRead,
  useNotifications,
} from "@modules/notifications";
import { roleMenuItems } from "../../constants/menuConfig";
import { getUserAvatarUrl, getUserDisplayName } from "../../utils";
import { ThemeToggle } from "../ThemeToggle";
import "./styles.scss";

const { Sider } = Layout;

type MenuItem = Required<MenuProps>["items"][number];

export interface SideBarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  onOpenAccountSettings?: () => void;
}

export function SideBar({
  collapsed,
  onToggleCollapse,
  onOpenAccountSettings,
}: SideBarProps) {
  const { signOut, user } = useAuth();
  const role = getUserRoleName(user?.userRole);
  const navigate = useNavigate();
  const location = useLocation();
  const { modal } = App.useApp();

  const notificationsQuery = useNotifications();
  const markNotificationRead = useMarkNotificationRead();
  const notifications = notificationsQuery.data ?? [];
  const unreadCount = notifications.filter((item) => !item.isRead).length;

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
    <div className="cms-sidebar__notifications">
      <div className="cms-sidebar__notifications-header">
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
          renderItem={(item) => (
            <List.Item
              className={
                item.isRead ? undefined : "cms-sidebar__notification--unread"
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

  const userDisplayName = getUserDisplayName(
    user,
    role === "admin" ? "Admin" : "Chủ phòng",
  );
  const userAvatarUrl = getUserAvatarUrl(user);

  return (
    <Sider
      collapsible
      collapsed={collapsed}
      collapsedWidth={72}
      trigger={null}
      width={268}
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
            {role === "admin" ? "Admin" : "Chủ phòng"}
          </Typography.Text>
        </div>
      </div>

      <div className="cms-sidebar__menu-wrapper">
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
        {collapsed ? (
          <div className="cms-sidebar__footer-collapsed">
            <ThemeToggle
              className="cms-sidebar__footer-btn"
              tooltipPlacement="right"
            />

            <Popover
              content={notificationContent}
              trigger="click"
              placement="rightBottom"
              overlayClassName="cms-sidebar__popover"
            >
              <Tooltip title="Thông báo" placement="right">
                <Button
                  className="cms-sidebar__footer-btn"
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

            <Tooltip
              title={`${userDisplayName} (${user?.email ?? ""})`}
              placement="right"
            >
              <button
                type="button"
                className="cms-sidebar__user-trigger cms-sidebar__user-trigger--collapsed"
                onClick={onOpenAccountSettings}
                aria-label="Tài khoản cá nhân"
              >
                <Avatar
                  size={36}
                  src={userAvatarUrl}
                  icon={<UserOutlined />}
                  className="cms-sidebar__footer-avatar"
                />
              </button>
            </Tooltip>

            <Tooltip title="Đăng xuất" placement="right">
              <Button
                className="cms-sidebar__footer-btn logout-btn"
                shape="circle"
                icon={<LogoutOutlined />}
                onClick={handleLogout}
                aria-label="Đăng xuất"
              />
            </Tooltip>
          </div>
        ) : (
          <div className="cms-sidebar__footer-expanded">
            <button
              type="button"
              className="cms-sidebar__user-section cms-sidebar__user-trigger"
              onClick={onOpenAccountSettings}
              aria-label="Tài khoản cá nhân"
            >
              <Avatar
                size={36}
                src={userAvatarUrl}
                icon={<UserOutlined />}
                className="cms-sidebar__footer-avatar"
              />
              <div className="cms-sidebar__user-details">
                <Typography.Text
                  strong
                  className="cms-sidebar__user-name"
                  ellipsis
                >
                  {userDisplayName}
                </Typography.Text>
                <Typography.Text
                  type="secondary"
                  className="cms-sidebar__user-email"
                  ellipsis
                >
                  {user?.email ??
                    (role === "admin" ? "Quản trị viên" : "Chủ phòng")}
                </Typography.Text>
              </div>
            </button>

            <div className="cms-sidebar__footer-actions">
              <ThemeToggle
                className="cms-sidebar__action-btn"
                tooltipPlacement="top"
              />

              <Popover
                content={notificationContent}
                trigger="click"
                placement="rightBottom"
                overlayClassName="cms-sidebar__popover"
              >
                <Tooltip title="Thông báo" placement="top">
                  <Button
                    className="cms-sidebar__action-btn"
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

              <Tooltip title="Đăng xuất" placement="top">
                <Button
                  className="cms-sidebar__action-btn logout-btn"
                  shape="circle"
                  icon={<LogoutOutlined />}
                  onClick={handleLogout}
                  aria-label="Đăng xuất"
                />
              </Tooltip>
            </div>
          </div>
        )}
      </div>
    </Sider>
  );
}
