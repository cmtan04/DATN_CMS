import { expect, test } from "@playwright/test";

test("loads owner bookings and calendar from real API endpoints", async ({ page }) => {
  await page.route("**/auth/sign-in", async (route) => {
    await route.fulfill({ json: { accessToken: "owner-tok", refreshToken: "owner-ref" } });
  });
  await page.route("**/users/me", async (route) => {
    await route.fulfill({
      json: { id: 9, email: "owner@example.test", userRole: 1, profile: { fullName: "Owner E2E" } },
    });
  });
  await page.route("**/notifications/me**", async (route) => {
    await route.fulfill({ json: { items: [], unreadCount: 0 } });
  });
  await page.route("**/notifications/stream/**", async (route) => {
    await route.fulfill({ status: 200, contentType: "text/event-stream", body: "" });
  });
  const bookingQueries: string[] = [];
  await page.route("**/owner/bookings**", async (route) => {
    if (route.request().resourceType() !== "xhr") return route.fallback();
    bookingQueries.push(new URL(route.request().url()).search);
    await route.fulfill({
      json: {
        data: [
          {
            id: 7,
            bookingCode: "BK-LIVE-07",
            bookingType: "NIGHTLY",
            locationId: 10,
            locationName: "UC07 Villa",
            guest: { id: 3, fullName: "Nguyen Van A", email: "a@test.local", phoneNumber: "0912345678" },
            startDate: "2026-12-22",
            endDate: "2026-12-24",
            startTime: null,
            endTime: null,
            roomNumber: 1,
            status: 2,
            totalAmount: 2000000,
            createdAt: "2026-12-21T00:00:00.000Z",
          },
        ],
        meta: { page: 1, limit: 10, total: 1, totalPages: 1 },
        statusCounts: { created: 0, pending_payment: 0, confirmed: 1, cancelled: 0, completed: 0, checked_in: 0 },
      },
    });
  });
  await page.route("**/owner/calendar**", async (route) => {
    if (route.request().resourceType() !== "xhr") return route.fallback();
    await route.fulfill({
      json: {
        fromDate: "2026-12-01",
        toDate: "2026-12-31",
        locations: [{ id: 10, name: "UC07 Villa", quantity: 2, isActive: true, isLocked: false }],
        bookings: [
          {
            id: 7,
            bookingCode: "BK-LIVE-07",
            locationId: 10,
            bookingType: "NIGHTLY",
            startDate: "2026-12-22",
            endDate: "2026-12-24",
            roomNumber: 1,
            status: 2,
          },
        ],
      },
    });
  });

  await page.goto("/login");
  await page.getByPlaceholder("admin@stayhub.vn hoặc tài khoản chủ cơ sở").fill("owner@example.test");
  await page.getByPlaceholder("Nhập mật khẩu").fill("MockTest1");
  await page.getByRole("button", { name: "Đăng nhập hệ thống" }).click();
  await expect(page).toHaveURL(/\/owner\/dashboard$/);

  await page.goto("/owner/bookings");
  await expect(page.getByText("BK-LIVE-07 - UC07 Villa")).toBeVisible();
  // The day it was booked, which the list is sorted by; not the check-in day.
  await expect(page.getByText("· 21/12/26")).toBeVisible();
  expect(bookingQueries.at(-1)).toContain("sortBy=date&sortOrder=DESC");

  await page.getByText("Ngày đặt: Mới nhất").click();
  await page.getByText("Tổng tiền: Tăng dần").click();
  await expect
    .poll(() => bookingQueries.at(-1))
    .toContain("sortBy=amount&sortOrder=ASC");

  await page.goto("/owner/calendar");
  await expect(page.getByText(/BK-LIVE-07 - UC07 Villa/).first()).toBeVisible();
});
