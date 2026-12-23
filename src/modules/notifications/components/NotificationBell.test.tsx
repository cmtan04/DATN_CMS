import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { App } from "antd";
import { MemoryRouter, useLocation } from "react-router-dom";
import { expect, it, vi } from "vitest";
import { NotificationBell } from "./NotificationBell";

let item: Record<string, unknown>;
vi.mock("../hooks/useNotifications", () => ({
  useNotifications: () => ({ data: { items: [item], unreadCount: 0 } }),
  useMarkNotificationRead: () => ({ mutate: vi.fn() }),
}));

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
