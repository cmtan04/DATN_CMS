import { expect, test } from "@playwright/test";

const statusCounts = {
  created: 0,
  pending_payment: 1,
  confirmed: 2,
  cancelled: 0,
  completed: 1,
  checked_in: 0,
  no_show: 1,
};
const series = [
  { date: "2026-12-01", revenue: 2000000, bookings: 3, occupancyRate: 10 },
  { date: "2026-12-02", revenue: 3000000, bookings: 2, occupancyRate: 20 },
];

test("loads Owner & Admin dashboards, reports, and triggers CSV export", async ({
  page,
}) => {
  await page.route("**/auth/sign-in", async (route) => {
    await route.fulfill({ json: { accessToken: "admin-tok", refreshToken: "admin-ref" } });
  });
  await page.route("**/users/me", async (route) => {
    await route.fulfill({
      json: { id: 1, email: "admin@example.test", userRole: 0, profile: { fullName: "Admin E2E" } },
    });
  });
  await page.route("**/notifications/me**", async (route) => {
    await route.fulfill({ json: { items: [], unreadCount: 0 } });
  });
  await page.route("**/notifications/stream/**", async (route) => {
    await route.fulfill({ status: 200, contentType: "text/event-stream", body: "" });
  });
  await page.route("**/admin/dashboard", async (route) => {
    if (route.request().resourceType() !== "xhr") return route.fallback();
    await route.fulfill({
      json: {
        totalUsers: 25,
        totalOwners: 5,
        totalLocations: 12,
        totalBookings: 40,
        totalRevenue: 5000000,
        statusCounts,
        series,
        recentBookings: [
          { id: 1, bookingCode: "UC08CODE", status: 6, createdAt: "2026-12-01T03:00:00.000Z", locationName: "UC08 Villa", guestName: "E2E Guest" },
        ],
        pendingQueues: { ownerApplications: 2, refundRequests: 1 },
      },
    });
  });
  await page.route("**/admin/reports/overview", async (route) => {
    if (route.request().resourceType() !== "xhr") return route.fallback();
    await route.fulfill({
      json: {
        items: [{ locationId: 10, locationName: "UC08 Villa", bookingCount: 4, totalRevenue: 5000000 }],
        totalBookings: 4,
        totalRevenue: 5000000,
        statusCounts,
        series,
        recentCustomers: [
          { id: 7, fullName: "E2E Guest", email: null, phoneNumber: null, avatarUrl: null, status: 0, bookingCount: 4, totalAmount: 900000, lastBookingAt: "2026-12-01T03:00:00.000Z" },
        ],
      },
    });
  });
  let exported = false;
  await page.route("**/admin/reports/export**", async (route) => {
    exported = true;
    await route.fulfill({
      status: 200,
      contentType: "text/csv; charset=utf-8",
      body: "\uFEFFLocation ID,Location Name\n10,UC08 Villa\n",
    });
  });

  await page.goto("/login");
  await page.getByPlaceholder("admin@stayhub.vn hoặc tài khoản chủ cơ sở").fill("admin@example.test");
  await page.getByPlaceholder("Nhập mật khẩu").fill("MockTest1");
  await page.getByRole("button", { name: "Đăng nhập hệ thống" }).click();
  await expect(page).toHaveURL(/\/admin\/dashboard$/);
  await expect(page.getByText("Hàng đợi chờ duyệt")).toBeVisible();

  await expect(page.getByText("UC08CODE - UC08 Villa")).toBeVisible();
  await expect(page.locator(".ant-empty")).toHaveCount(0);

  await page.goto("/admin/reports");
  await expect(page.getByRole("cell", { name: "E2E Guest" })).toBeVisible();
  await expect(page.locator(".ant-empty")).toHaveCount(0);
  await expect(page.getByRole("cell", { name: "UC08 Villa" })).toBeVisible();
  await page.getByRole("button", { name: /Xuất báo cáo CSV/i }).click();
  await expect.poll(() => exported).toBe(true);
});

test("lists real admin bookings and owner customers instead of sample data", async ({
  page,
}) => {
  let role = 0;
  const queries: string[] = [];
  await page.addInitScript(() => {
    localStorage.setItem("accessToken", "tok");
    localStorage.setItem("refreshToken", "ref");
  });
  await page.route("**/*", async (route) => {
    if (!["xhr", "fetch"].includes(route.request().resourceType()))
      return route.continue();
    const url = new URL(route.request().url());
    const meta = { page: 1, limit: 10, total: 1, totalPages: 1 };
    if (url.pathname.endsWith("/users/me"))
      return route.fulfill({
        json: { id: 1, email: "e2e@example.test", userRole: role, status: 0, ownerRequestStatus: 2, profile: { fullName: "E2E" } },
      });
    if (url.pathname.endsWith("/admin/bookings")) {
      queries.push(url.search);
      return route.fulfill({
        json: {
          data: [
            {
              id: 3, bookingCode: "REALCODE", bookingType: "HOURLY", status: 6,
              startDate: "2026-12-01", endDate: "2026-12-01", startTime: null, endTime: null,
              totalAmount: 250000, createdAt: "2026-12-01T03:00:00.000Z",
              location: { id: 1, name: "Real Villa" },
              guest: { id: 4, fullName: "Real Guest", email: null },
              owner: { id: 2, fullName: "Real Owner", reportedNoShowCount: 0, finishedCount: 0 },
              noShowState: "CLOSED", noShowAt: null, noShowReportedByOwner: false, arrivalNote: null,
              cancelReason: null, cancelledByAdmin: false, depositAmount: 0,
            },
          ],
          meta: { ...meta, disputedCount: 0 },
        },
      });
    }
    if (url.pathname.endsWith("/owner/customers"))
      return route.fulfill({
        json: {
          data: [
            { id: 4, fullName: "Real Guest", email: null, phoneNumber: "0900000000", avatarUrl: null, status: 0, bookingCount: 2, totalAmount: 250000, lastBookingAt: "2026-12-01T03:00:00.000Z" },
          ],
          meta,
        },
      });
    return route.fulfill({ json: { items: [], unreadCount: 0 } });
  });

  await page.goto("/admin/bookings?status=no_show&sortBy=amount&sortOrder=ASC");
  await expect(page.getByRole("row", { name: /REALCODE.*Real Guest/ })).toBeVisible();
  await expect(page.getByText(/SHB-2026/)).toHaveCount(0);
  expect(queries[0]).toContain("status=6");
  expect(queries[0]).toContain("sortBy=amount&sortOrder=ASC");

  role = 1;
  await page.goto("/owner/customers");
  await expect(page.getByText("Real Guest")).toBeVisible();
  await expect(page.getByText("2 lượt đặt")).toBeVisible();
});
