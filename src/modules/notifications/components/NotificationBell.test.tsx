import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { App } from "antd";
import { MemoryRouter, useLocation } from "react-router-dom";
import { beforeEach, expect, it, vi } from "vitest";
import { NotificationBell } from "./NotificationBell";

let item: Record<string, unknown>;
let unreadCount = 0;
let isPending = false;
const markAll = vi.fn();
vi.mock("../hooks/useNotifications", () => ({
  useNotifications: () => ({ data: { items: [item], unreadCount } }),
  useMarkNotificationRead: () => ({ mutate: vi.fn() }),
  useMarkAllNotificationsRead: () => ({ mutate: markAll, isPending }),
}));

beforeEach(() => {
  unreadCount = 0;
  isPending = false;
  markAll.mockReset();
});

const Where = () => {
  const { pathname, search } = useLocation();
  return <output aria-label="Trang">{pathname + search}</output>;
};

it.each([
  [true, "TRANSFER_ALERT", "Khoản chi cho chủ cơ sở #5 chưa rõ kết quả", "/admin/payouts"],
  [true, "TRANSFER_ALERT", "Khoản hoàn tiền #5 chưa rõ kết quả", "/admin/refunds"],
  [true, "REFUND_REQUESTED", "Đơn A", "/admin/refunds"],
  [true, "BANK_ACCOUNT_CHANGED", "Khoản chi trả #5", "/admin/payouts"],
  [false, "BANK_ACCOUNT_CHANGED", "Tài khoản mới", "/owner/payouts"],
  [true, "NO_SHOW_DISPUTED", "Đơn B", "/admin/bookings?noShowState=DISPUTED"],
  [false, "NO_SHOW_DECIDED", "Đơn C", "/owner/bookings"],
  [false, "OWNER_PAYOUT", "Bạn sẽ nhận 5 VND", "/owner/payouts"],
  [true, "LOCATION_UNLOCK_REQUESTED", "Chủ cơ sở xin mở khóa", "/admin/unlock-requests"],
  [
    true,
    "ACCOUNT_UNLOCK_REQUESTED",
    "a@example.test xin mở khóa",
    "/admin/unlock-requests?tab=accounts",
    undefined,
    ["admin", "unlock-requests"],
  ],
  [false, "LOCATION_UNLOCK_REJECTED", "Vẫn bị khóa", "/owner/locations?status=locked"],
  [false, "BOOKING_CREATED", "Có thay đổi trong lịch đặt phòng của cơ sở.", "/owner/bookings"],
  [false, "HOLD_EXPIRED", "Có thay đổi trong lịch đặt phòng của cơ sở.", "/owner/bookings"],
  [false, "PAYMENT_SUCCEEDED", "Đơn DEMO-BK-01 đã trả cọc và được xác nhận.", "/owner/bookings?search=DEMO-BK-01"],
  [false, "BOOKING_CANCELLED", "Quản trị viên đã hủy đơn 1A2B3C4D5E. Lý do: X.", "/owner/bookings?search=1A2B3C4D5E"],
  [false, "NO_SHOW_DECIDED", "Quản trị viên kết luận khách không đến với đơn 1A2B3C4D5E. Lý do: X", "/owner/bookings?search=1A2B3C4D5E"],
  [
    false,
    "REVIEW_CREATED",
    'Địa điểm "Nhà A & B" vừa nhận được đánh giá 5 sao.',
    "/owner/reviews?location=Nh%C3%A0%20A%20%26%20B",
    undefined,
    ["location-reviews"],
  ],
  [true, "REVIEW_REPORTED", "Đánh giá #5 vừa bị báo cáo", "/admin/reviews", undefined, ["admin", "review-reports"]],
  [false, "GENERAL", 'Địa điểm "A" bị khóa. Lý do: X', "/owner/locations?status=locked", "Địa điểm đã bị khóa"],
  [false, "GENERAL", 'Địa điểm "A" đã được mở khóa', "/owner/locations", "Địa điểm đã được mở khóa"],
  [
    true,
    "GENERAL",
    "Đơn 1A2B3C4D5E: PayOS báo đã nhận 5 VND",
    "/admin/bookings?search=1A2B3C4D5E",
    "Thanh toán cần đối soát",
  ],
] as Array<[boolean, string, string, string, string?, string[]?]>)(
  "opens the page for admin=%s %s: %s", async (isAdmin, type, message, target, title = "Tiêu đề", refreshed) => {
  item = { id: 1, type, title, message, isRead: true, createdAt: "2026-12-20T03:00:00.000Z" };
  const client = new QueryClient();
  const invalidate = vi.spyOn(client, "invalidateQueries");
  render(
    <QueryClientProvider client={client}>
      <App>
        <MemoryRouter>
          <NotificationBell userId={1} isAdmin={isAdmin} sidebar="expanded" />
          <Where />
        </MemoryRouter>
      </App>
    </QueryClientProvider>,
  );
  fireEvent.click(screen.getByRole("button", { name: "Thông báo" }));
  fireEvent.click(await screen.findByText(message));
  expect(screen.getByLabelText("Trang").textContent).toBe(target);
  expect(invalidate).toHaveBeenCalledWith({
    queryKey: refreshed ?? target.split("?")[0].split("/").slice(1),
  });
});

it("leaves an account notice without a page as plain text", async () => {
  item = {
    id: 1,
    type: "GENERAL",
    title: "Tài khoản đã được kích hoạt lại",
    message: "Tài khoản của bạn đã được mở khóa.",
    isRead: true,
    createdAt: "2026-12-20T03:00:00.000Z",
  };
  render(
    <QueryClientProvider client={new QueryClient()}>
      <App>
        <MemoryRouter>
          <NotificationBell userId={1} isAdmin={false} sidebar="expanded" />
        </MemoryRouter>
      </App>
    </QueryClientProvider>,
  );
  fireEvent.click(screen.getByRole("button", { name: "Thông báo" }));
  const text = await screen.findByText("Tài khoản của bạn đã được mở khóa.");
  expect(text.closest("button")).toBeNull();
});

const MARK_ALL = "Đánh dấu tất cả là đã đọc";
const bell = () => (
  <QueryClientProvider client={new QueryClient()}>
    <App>
      <MemoryRouter>
        <NotificationBell userId={1} isAdmin />
      </MemoryRouter>
    </App>
  </QueryClientProvider>
);
const lastCall = () => markAll.mock.lastCall![1] as {
  onSuccess: (confirmed: boolean) => void;
  onError: () => void;
  onSettled: () => void;
};

it("offers to mark all by the server's count, once per click, and keeps the keyboard in the panel", async () => {
  // Everything loaded is read, so what is unread is further down.
  item = { id: 1, type: "GENERAL", title: "Cũ", message: "x", isRead: true, createdAt: "2026-12-20T03:00:00.000Z" };
  unreadCount = 3;
  const { rerender } = render(bell());
  fireEvent.click(screen.getByRole("button", { name: "Thông báo" }));
  const button = await screen.findByRole("button", { name: MARK_ALL });
  button.focus();
  fireEvent.click(button);
  fireEvent.click(button);
  expect(markAll).toHaveBeenCalledTimes(1);

  unreadCount = 0;
  act(() => {
    lastCall().onSuccess(true);
    lastCall().onSettled();
  });
  rerender(bell());
  expect(screen.queryByRole("button", { name: MARK_ALL })).toBeNull();
  expect(screen.getByRole("status").textContent).toBe("Đã đánh dấu tất cả là đã đọc");
  expect(document.activeElement?.className).toContain("cms-notification-panel");

  unreadCount = 1;
  rerender(bell());
  expect(screen.getByRole("button", { name: MARK_ALL })).toBeTruthy();
});

it("shows that marking all is running, and says nothing about a session that ended", async () => {
  item = { id: 1, type: "GENERAL", title: "Mới", message: "x", isRead: false, createdAt: "2026-12-20T03:00:00.000Z" };
  unreadCount = 1;
  const { rerender } = render(bell());
  fireEvent.click(screen.getByRole("button", { name: "Thông báo" }));
  fireEvent.click(await screen.findByRole("button", { name: MARK_ALL }));
  isPending = true;
  rerender(bell());
  expect(screen.getByRole("button", { name: new RegExp(MARK_ALL) }).className).toContain("ant-btn-loading");
  act(() => {
    lastCall().onSuccess(false);
    lastCall().onSettled();
  });
  expect(screen.getByRole("status").textContent).toBe("");
});

it("says when marking all failed and lets the reader try again", async () => {
  item = { id: 1, type: "GENERAL", title: "Mới", message: "x", isRead: false, createdAt: "2026-12-20T03:00:00.000Z" };
  unreadCount = 1;
  render(bell());
  fireEvent.click(screen.getByRole("button", { name: "Thông báo" }));
  const button = await screen.findByRole("button", { name: MARK_ALL });
  fireEvent.click(button);
  act(() => {
    lastCall().onError();
    lastCall().onSettled();
  });
  expect(await screen.findByText("Không thể đánh dấu tất cả là đã đọc. Vui lòng thử lại.")).toBeTruthy();
  expect(screen.getByRole("status").textContent).toBe("");
  fireEvent.click(button);
  expect(markAll).toHaveBeenCalledTimes(2);
});
