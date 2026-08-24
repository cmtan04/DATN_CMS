import { BellOutlined, LogoutOutlined, UserOutlined } from "@ant-design/icons";
import {
  App,
  Avatar,
  Badge,
  Button,
  Empty,
  Layout,
  List,
  Popover,
  Space,
  Typography,
} from "antd";
import { useNavigate } from "react-router-dom";
import { useAuth, getUserRoleName } from "@modules/auth";
import {
  useNotifications,
  useMarkNotificationRead,
} from "@modules/notifications";
import type { NotificationItem } from "@shared/types";

const { Header: AntHeader } = Layout;

export function Header() {
  const { signOut, user } = useAuth();
  const role = getUserRoleName(user?.userRole);
  const navigate = useNavigate();
  const { modal } = App.useApp();
  const notificationsQuery = useNotifications();
  const markNotificationRead = useMarkNotificationRead();
  const notifications = notificationsQuery.data ?? [];
  const unreadCount = notifications.filter(
    (item: NotificationItem) => !item.isRead,
  ).length;

  const handleLogout = () => {
    modal.confirm({
      title: "Dang xuat khoi CMS?",
      okText: "Dang xuat",
      cancelText: "Huy",
      onOk: () => {
        signOut();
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
                  <Space direction="vertical" size={2}>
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
          description="Chua co thong bao."
        />
      )}
    </div>
  );

  return (
    <AntHeader className="cms-header">
      <Space className="cms-header__account">
        <Popover
          content={notificationContent}
          title="Thong bao"
          trigger="click"
          placement="bottomRight"
        >
          <Button
            shape="circle"
            icon={
              <Badge count={unreadCount} size="small">
                <BellOutlined />
              </Badge>
            }
            aria-label="Thong bao"
          />
        </Popover>
        <Avatar icon={<UserOutlined />} />
        <div className="cms-header__profile">
          <Typography.Text strong>
            {user?.fullName ?? (role === "admin" ? "Admin" : "Chu phong")}
          </Typography.Text>
          <Typography.Text type="secondary">{user?.email}</Typography.Text>
        </div>
        <Button icon={<LogoutOutlined />} onClick={handleLogout}>
          Dang xuat
        </Button>
      </Space>
    </AntHeader>
  );
}
