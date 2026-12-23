import { expect, test } from "@playwright/test";

test("Admin UC-10 covers location lock, location-type CRUD, review reports queue, and refunds reconciliation", async ({
  page,
}) => {
  await page.route("**/auth/sign-in", async (route) => {
    await route.fulfill({
      json: { accessToken: "admin-tok", refreshToken: "admin-ref" },
    });
  });
  await page.route("**/users/me", async (route) => {
    await route.fulfill({
      json: {
        id: 1,
        email: "admin@example.test",
        userRole: 0,
        profile: { fullName: "Admin E2E" },
      },
    });
  });
  await page.route("**/notifications/me**", async (route) => {
    await route.fulfill({ json: { items: [], unreadCount: 0 } });
  });
  await page.route("**/notifications/stream/**", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "text/event-stream",
      body: "",
    });
  });
  await page.route("**/admin/dashboard**", async (route) => {
    if (route.request().resourceType() !== "xhr") return route.fallback();
    await route.fulfill({
      json: {
        totalUsers: 10,
        totalOwners: 3,
        newUsers: 0,
        newOwners: 0,
        totalLocations: 2,
        totalBookings: 5,
        totalRevenue: 1000000,
        pendingQueues: { ownerApplications: 0, refundRequests: 1, ownerPayouts: 0 },
      },
    });
  });

  // UC-10.1 Locations
  await page.route("**/locations/location-types", async (route) => {
    if (route.request().resourceType() !== "xhr") return route.fallback();
    await route.fulfill({
      json: [
        { id: 1, name: "Villa", code: "VILLA", typeUnit: "căn", canHaveMultiRoom: true, isActive: true },
      ],
    });
  });
  await page.route("**/admin/locations**", async (route) => {
    if (route.request().resourceType() !== "xhr") return route.fallback();
    if (route.request().method() === "GET") {
      await route.fulfill({
        json: {
          data: [
            {
              id: 1,
              name: "UC10 Villa",
              isActive: true,
              isLocked: false,
              price: 1000000,
              createdAt: "2026-01-01T00:00:00.000Z",
              type: { id: 1, name: "Villa" },
            },
          ],
          meta: { page: 1, limit: 5, total: 1, totalPages: 1 },
        },
      });
      return;
    }
    return route.fallback();
  });
  await page.route("**/admin/locations/1/upcoming-bookings", (route) =>
    route.fulfill({ json: { count: 0, paidCount: 0, depositTotal: 0 } }),
  );
  let lockPayload: unknown = null;
  await page.route("**/admin/locations/1/status", async (route) => {
    if (route.request().resourceType() !== "xhr") return route.fallback();
    lockPayload = route.request().postDataJSON();
    await route.fulfill({ json: { id: 1, isLocked: true, isActive: false } });
  });

  // UC-10.2 Categories
  let createdTypePayload: unknown = null;
  await page.route("**/admin/location-types", async (route) => {
    if (route.request().resourceType() !== "xhr") return route.fallback();
    if (route.request().method() === "POST") {
      createdTypePayload = route.request().postDataJSON();
      await route.fulfill({ json: { id: 2, ...(createdTypePayload as object) } });
      return;
    }
    return route.fallback();
  });
  await page.route("**/services**", async (route) => {
    if (route.request().resourceType() !== "xhr") return route.fallback();
    await route.fulfill({ json: [{ id: 1, name: "Wi-Fi", icon: "wifi", isActive: true }] });
  });

  // UC-10.3 Review Reports
  await page.route("**/admin/review-reports**", async (route) => {
    if (route.request().resourceType() !== "xhr") return route.fallback();
    if (route.request().method() === "GET") {
      await route.fulfill({
        json: {
          data: [
            {
              id: 5,
              reviewId: 55,
              reporterId: 2,
              reason: "Spam quang cao",
              status: "PENDING",
              createdAt: "2026-01-05T00:00:00.000Z",
              reviewComment: "Link rac spam",
              reviewRating: 1,
              reviewIsHidden: false,
            },
          ],
          meta: { page: 1, limit: 50, total: 1, totalPages: 1 },
        },
      });
      return;
    }
    return route.fallback();
  });
  let reportResolvePayload: unknown = null;
  await page.route("**/admin/review-reports/5", async (route) => {
    if (route.request().resourceType() !== "xhr") return route.fallback();
    reportResolvePayload = route.request().postDataJSON();
    await route.fulfill({ json: { id: 5, status: "RESOLVED" } });
  });

  // UC-10.4 Refunds (BE shape)
  let refundStatus = "PENDING";
  await page.route("**/admin/refunds**", async (route) => {
    if (route.request().resourceType() !== "xhr") return route.fallback();
    if (route.request().method() === "GET") {
      await route.fulfill({
        json: {
          data: [
            {
              id: 9,
              bookingCode: "SHB-REFUND-09",
              userFullName: "Le Thi Khach",
              totalAmount: 1000000,
              refundAmount: 500000,
              cancellationFee: 500000,
              refundPercentage: 50,
              bankName: "VCB",
              accountNumber: "0123456789",
              accountHolder: "LE THI KHACH",
              reason: "Doi lich",
              status: refundStatus,
              manualBy: refundStatus === "MANUAL" ? 1 : null,
              createdAt: "2026-01-06T00:00:00.000Z",
              updatedAt: "2026-01-06T00:00:00.000Z",
            },
          ],
          meta: { page: 1, limit: 10, total: 1, totalPages: 1 },
        },
      });
      return;
    }
    return route.fallback();
  });
  for (const url of ["**/admin/refunds/9/transfers", "**/banks"]) {
    await page.route(url, (route) =>
      route.request().resourceType() === "xhr"
        ? route.fulfill({ json: [] })
        : route.fallback(),
    );
  }

  let refundPayload: unknown = null;
  await page.route("**/admin/refunds/9", async (route) => {
    if (route.request().resourceType() !== "xhr") return route.fallback();
    refundPayload = route.request().postDataJSON();
    await route.fulfill({ json: { id: 9, status: "COMPLETED" } });
  });

  await page.route("**/admin/refunds/9/manual-claim", async (route) => {
    refundStatus = "MANUAL";
    await route.fulfill({
      json: {
        id: 9,
        totalAmount: 1000000,
        refundAmount: 500000,
        cancellationFee: 500000,
        refundPercentage: 50,
        bankName: "VCB",
        accountNumber: "0123456789",
        accountHolder: "LE THI KHACH",
        status: refundStatus,
        manualBy: 1,
        updatedAt: "2026-01-07T00:00:00.000Z",
      },
    });
  });

  // Sign in
  await page.goto("/login");
  await page
    .getByPlaceholder("admin@stayhub.vn hoặc tài khoản chủ cơ sở")
    .fill("admin@example.test");
  await page.getByPlaceholder("Nhập mật khẩu").fill("MockTest1");
  await page.getByRole("button", { name: "Đăng nhập hệ thống" }).click();
  await expect(page).toHaveURL(/\/admin\/dashboard$/);

  // UC-10.1
  await page.goto("/admin/locations");
  await expect(page.getByText("UC10 Villa")).toBeVisible();
  await page.getByRole("row", { name: /UC10 Villa/ }).getByLabel("Khóa địa điểm").click();
  await page
    .getByPlaceholder("Nhập lý do khóa địa điểm (bắt buộc)")
    .fill("Vi pham quy dinh");
  await page
    .getByRole("dialog", { name: "Khóa địa điểm vi phạm" })
    .getByRole("button", { name: "Khóa địa điểm" })
    .click();
  await expect
    .poll(() => lockPayload)
    .toEqual({ isLocked: true, lockReason: "Vi pham quy dinh" });

  // UC-10.2
  await page.goto("/admin/categories");
  await expect(page.getByRole("cell", { name: "Villa", exact: true })).toBeVisible();
  await page.getByRole("button", { name: /Thêm loại hình/ }).click();
  await page.getByLabel("Tên hiển thị").fill("Boutique");
  await page.getByLabel("Mã loại hình").fill("BOUTIQUE");
  await page.getByRole("dialog").getByRole("button", { name: "Lưu" }).click();
  await expect
    .poll(() => createdTypePayload)
    .toMatchObject({ name: "Boutique", code: "BOUTIQUE" });

  // UC-10.3
  await page.goto("/admin/reviews");
  await expect(page.getByText("Link rac spam")).toBeVisible();
  await page.getByRole("button", { name: /Ẩn & xử lý/ }).click();
  await expect
    .poll(() => reportResolvePayload)
    .toEqual({ status: "RESOLVED", hideReview: true });

  // UC-10.4
  await page.goto("/admin/refunds");
  await expect(page.getByText("SHB-REFUND-09")).toBeVisible();
  await page.getByRole("button", { name: "Xem" }).click();
  await expect(page.getByText("Phí hủy")).toBeVisible();
  await page.getByRole("button", { name: "Nhận chuyển tay" }).click();
  await page.getByLabel("Mã giao dịch ngân hàng").fill("FT-UC10");
  await page.getByRole("button", { name: "Ghi nhận đã chuyển" }).click();
  await page.getByRole("button", { name: "Đã chuyển đủ" }).click();
  await expect
    .poll(() => refundPayload)
    .toEqual({ status: "COMPLETED", transferReference: "FT-UC10" });
});
