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
])("opens the page for admin=%s %s: %s", async (isAdmin, type, message, target) => {
  item = { id: 1, type, title: "Tiêu đề", message, isRead: true, createdAt: "2026-12-20T03:00:00.000Z" };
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
  expect(screen.getByLabelText("Trang")).toHaveTextContent(target);
  expect(invalidate).toHaveBeenCalledWith({ queryKey: target.split("?")[0].split("/").slice(1) });
});
