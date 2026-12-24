import { useRef, useState } from "react";
import { BellOutlined } from "@ant-design/icons";
import { useQueryClient } from "@tanstack/react-query";
import { Alert, App, Badge, Button, Empty, Popover, Space, Tooltip, Typography } from "antd";
import { useNavigate } from "react-router-dom";
import type { NotificationItem } from "@shared/types";
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
} from "../hooks/useNotifications";
import "./styles.scss";

const OWNER_APPLICATION_SUBMITTED = "OWNER_APPLICATION_SUBMITTED";
const QUESTION_CREATED = "QUESTION_CREATED";
const REFUND_REQUESTED = "REFUND_REQUESTED";
const OWNER_PAYOUT = "OWNER_PAYOUT";
const BANK_ACCOUNT_CHANGED = "BANK_ACCOUNT_CHANGED";
const TRANSFER_ALERT = "TRANSFER_ALERT";
const NO_SHOW_DISPUTED = "NO_SHOW_DISPUTED";
const NO_SHOW_DECIDED = "NO_SHOW_DECIDED";
const LOCATION_UNLOCK_REQUESTED = "LOCATION_UNLOCK_REQUESTED";
const LOCATION_UNLOCK_REJECTED = "LOCATION_UNLOCK_REJECTED";
const ACCOUNT_UNLOCK_REQUESTED = "ACCOUNT_UNLOCK_REQUESTED";
const REVIEW_CREATED = "REVIEW_CREATED";
const REVIEW_REPORTED = "REVIEW_REPORTED";
const ownerBookingTypes = new Set([
  "BOOKING_CREATED",
  "PAYMENT_SUCCEEDED",
  "HOLD_EXPIRED",
  "BOOKING_CANCELLED",
  NO_SHOW_DECIDED,
]);
/** Pages whose data does not sit under the same names as their address. */
const pageData = new Map([
  ["/owner/reviews", ["location-reviews"]],
  ["/admin/reviews", ["admin", "review-reports"]],
]);
const typeLabels = new Map([
  ["BOOKING_CREATED", "Đặt phòng"],
  ["PAYMENT_SUCCEEDED", "Thanh toán"],
  ["HOLD_EXPIRED", "Hết hạn giữ chỗ"],
  ["BOOKING_CANCELLED", "Hủy đặt phòng"],
  [REFUND_REQUESTED, "Yêu cầu hoàn tiền"],
  [OWNER_PAYOUT, "Chi trả"],
  [BANK_ACCOUNT_CHANGED, "Đổi tài khoản"],
  [TRANSFER_ALERT, "Cảnh báo chuyển tiền"],
  [NO_SHOW_DISPUTED, "Tranh chấp khách không đến"],
  [NO_SHOW_DECIDED, "Kết luận khách không đến"],
  ["REVIEW_REPLIED", "Phản hồi đánh giá"],
  [REVIEW_CREATED, "Đánh giá mới"],
  [REVIEW_REPORTED, "Báo cáo đánh giá"],
  [OWNER_APPLICATION_SUBMITTED, "Hồ sơ Chủ cơ sở"],
  ["OWNER_APPLICATION_DECIDED", "Kết quả hồ sơ"],
  [QUESTION_CREATED, "Câu hỏi mới"],
  [LOCATION_UNLOCK_REQUESTED, "Yêu cầu mở khóa"],
  [LOCATION_UNLOCK_REJECTED, "Từ chối mở khóa"],
  [ACCOUNT_UNLOCK_REQUESTED, "Yêu cầu mở khóa tài khoản"],
]);

/** Notifications for the CMS carry no link; only their text names the booking. */
const withBooking = (path: string, text: string) => {
  const code = /[Đđ]ơn ([0-9A-Z-]{6,})/.exec(text)?.[1];
  return code ? `${path}?search=${code}` : path;
};

interface NotificationBellProps {
  userId?: number;
  isAdmin: boolean;
  className?: string;
  sidebar?: "collapsed" | "expanded";
}

export function NotificationBell({ userId, isAdmin, className, sidebar }: NotificationBellProps) {
  const notifications = useNotifications(userId);
  const markRead = useMarkNotificationRead(userId);
  const markAllRead = useMarkAllNotificationsRead(userId);
  const isMarkingAll = useRef(false);
  const panel = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState("");
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { message } = App.useApp();
  const { items = [], unreadCount = 0 } = notifications.data ?? {};

  /** The page where the notification is handled, if there is one. */
  const targetOf = ({ type, title, message: text }: NotificationItem) => {
    if (isAdmin && type === OWNER_APPLICATION_SUBMITTED) return "/admin/owners";
    if (!isAdmin && type === QUESTION_CREATED) return "/owner/questions";
    if (isAdmin && type === LOCATION_UNLOCK_REQUESTED) return "/admin/unlock-requests";
    if (isAdmin && type === ACCOUNT_UNLOCK_REQUESTED) {
      return "/admin/unlock-requests?tab=accounts";
    }
    if (!isAdmin && type === LOCATION_UNLOCK_REJECTED) return "/owner/locations?status=locked";
    if (isAdmin && type === REFUND_REQUESTED) return "/admin/refunds";
    if (isAdmin && type === TRANSFER_ALERT) {
      // The alert carries no link; only its text tells what the money is for.
      return /chi cho chủ cơ sở/i.test(text) ? "/admin/payouts" : "/admin/refunds";
    }
    if (isAdmin && type === NO_SHOW_DISPUTED) {
      return "/admin/bookings?noShowState=DISPUTED";
    }
    if (!isAdmin && ownerBookingTypes.has(type)) return withBooking("/owner/bookings", text);
    if (!isAdmin && type === REVIEW_CREATED) {
      const place = /"(.+)"/.exec(text)?.[1];
      return place ? `/owner/reviews?location=${encodeURIComponent(place)}` : "/owner/reviews";
    }
    if (isAdmin && type === REVIEW_REPORTED) return "/admin/reviews";
    // These share the type of notices without a page; only the title tells them apart.
    if (isAdmin && title === "Thanh toán cần đối soát") return withBooking("/admin/bookings", text);
    if (!isAdmin && title === "Địa điểm đã bị khóa") return "/owner/locations?status=locked";
    if (!isAdmin && title === "Địa điểm đã được mở khóa") return "/owner/locations";
    if (type === OWNER_PAYOUT && !isAdmin) return "/owner/payouts";
    if (type === BANK_ACCOUNT_CHANGED) return isAdmin ? "/admin/payouts" : "/owner/payouts";
    return undefined;
  };

  const select = (item: NotificationItem) => {
    const target = targetOf(item);
    const openTarget = () => {
      if (!target) return;
      navigate(target);
      // The page may already be open: show what the notification is about.
      const [path] = target.split("?");
      void queryClient.invalidateQueries({
        queryKey: pageData.get(path) ?? path.split("/").slice(1),
      });
    };
    if (item.isRead) {
      openTarget();
      return;
    }

    markRead.mutate(item.id, {
      onSuccess: (confirmed) => {
        if (confirmed) openTarget();
      },
      onError: () => {
        void message.error("Không thể đánh dấu thông báo đã đọc. Vui lòng thử lại.");
      },
    });
  };

  const markAll = () => {
    // isPending arrives a moment later, so it lets a fast second click through.
    if (isMarkingAll.current) return;
    isMarkingAll.current = true;
    setStatus("");
    markAllRead.mutate(undefined, {
      onSuccess: (confirmed) => {
        if (!confirmed) return;
        setStatus("Đã đánh dấu tất cả là đã đọc");
        // The button goes away; keep the keyboard where it was.
        if (panel.current?.contains(document.activeElement)) panel.current.focus();
      },
      onError: () => {
        void message.error("Không thể đánh dấu tất cả là đã đọc. Vui lòng thử lại.");
      },
      onSettled: () => {
        isMarkingAll.current = false;
      },
    });
  };

  const content = (
    <div
      ref={panel}
      tabIndex={-1}
      className={sidebar ? "cms-sidebar__notifications cms-notification-panel" : "cms-notification-panel"}
    >
      {sidebar && (
        <div className="cms-sidebar__notifications-header">
          <Typography.Text strong>Thông báo</Typography.Text>
          <Badge count={unreadCount} overflowCount={unreadCount} size="small" />
        </div>
      )}
      <span role="status" className="cms-notification-list__sr-only">{status}</span>
      {unreadCount > 0 && (
        <div className="cms-notification-panel__actions">
          <Button type="link" size="small" loading={markAllRead.isPending} onClick={markAll}>
            Đánh dấu tất cả là đã đọc
          </Button>
        </div>
      )}
      <div className="cms-notification-panel__body">
        {notifications.isLoading && <p role="status">Đang tải thông báo…</p>}
        {notifications.isError && (
          <Alert
            type="error"
            title="Không thể tải thông báo."
            action={<Button size="small" onClick={() => void notifications.refetch()}>Thử lại</Button>}
          />
        )}
        {items.length > 0 && (
          <ul className="cms-notification-list" aria-label="Danh sách thông báo">
            {items.map((item) => {
              const details = (
                <Space orientation="vertical" size={2}>
                  <Typography.Text strong={!item.isRead}>{item.title}</Typography.Text>
                  <Typography.Text>{item.message}</Typography.Text>
                  <Typography.Text type="secondary">
                    {typeLabels.get(item.type) ?? "Chung"} · {new Date(item.createdAt).toLocaleString("vi-VN")}
                  </Typography.Text>
                </Space>
              );

              return (
                <li key={item.id} className={item.isRead ? undefined : "cms-notification-list__unread"}>
                  {item.isRead && !targetOf(item) ? (
                    <div className="cms-notification-list__item">{details}</div>
                  ) : (
                    <button
                      type="button"
                      className="cms-notification-list__item"
                      disabled={markRead.isPending}
                      onClick={() => select(item)}
                    >
                      {details}
                      {!item.isRead && <span className="cms-notification-list__sr-only">Chưa đọc</span>}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        {!notifications.isLoading && !notifications.isError && items.length === 0 && (
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Chưa có thông báo." />
        )}
      </div>
    </div>
  );

  return (
    <Popover
      content={content}
      title={sidebar ? undefined : "Thông báo"}
      trigger="click"
      placement={sidebar ? "rightBottom" : "bottomRight"}
      classNames={sidebar ? { root: "cms-sidebar__popover" } : undefined}
    >
      <Tooltip title="Thông báo" placement={sidebar === "collapsed" ? "right" : "top"}>
        <Button
          className={className}
          shape="circle"
          icon={
            <Badge count={unreadCount} overflowCount={unreadCount} size="small">
              <BellOutlined />
            </Badge>
          }
          aria-label="Thông báo"
          aria-description={`${unreadCount} thông báo chưa đọc`}
        />
      </Tooltip>
    </Popover>
  );
}
