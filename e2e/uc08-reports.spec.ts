import { expect, test } from "@playwright/test";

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

  await page.goto("/admin/reports");
  await expect(page.getByRole("cell", { name: "UC08 Villa" })).toBeVisible();
  await page.getByRole("button", { name: /Xuất báo cáo CSV/i }).click();
  await expect.poll(() => exported).toBe(true);
});
