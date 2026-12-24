import { expect, test } from "@playwright/test";
import { admin, open, pageOf, press } from "./helpers/mock-api";

test("Admin UC-09 manages users (self-lock guard + lock reason) and owners (mandatory rejectReason + application details)", async ({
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
        totalUsers: 2,
        totalOwners: 1,
        newUsers: 0,
        newOwners: 0,
        totalLocations: 1,
        totalBookings: 0,
        totalRevenue: 0,
        pendingQueues: { ownerApplications: 1, refundRequests: 0, ownerPayouts: 0 },
      },
    });
  });

  await page.route("**/admin/users**", async (route) => {
    if (route.request().resourceType() !== "xhr") return route.fallback();
    if (route.request().method() === "GET") {
      await route.fulfill({
        json: {
          data: [
            {
              id: 1,
              email: "admin@example.test",
              userRole: 2,
              status: 0,
              createdAt: "2026-01-01T00:00:00.000Z",
              profile: { fullName: "Admin E2E", phoneNumber: "0900000001" },
            },
            {
              id: 2,
              email: "khach@example.test",
              userRole: 0,
              status: 0,
              createdAt: "2026-01-02T00:00:00.000Z",
              profile: { fullName: "Nguyen Van Khach", phoneNumber: "0900000002" },
            },
          ],
          meta: { page: 1, limit: 10, total: 2, totalPages: 1 },
        },
      });
      return;
    }
    return route.fallback();
  });

  let userStatusPayload: unknown = null;
  await page.route("**/admin/users/2/status", async (route) => {
    if (route.request().resourceType() !== "xhr") return route.fallback();
    userStatusPayload = route.request().postDataJSON();
    await route.fulfill({
      json: { id: 2, status: 2 },
    });
  });

  await page.route("**/admin/owners**", async (route) => {
    if (route.request().resourceType() !== "xhr") return route.fallback();
    if (route.request().method() === "GET") {
      await route.fulfill({
        json: {
          data: [
            {
              id: 10,
              email: "owner10@example.test",
              userRole: 0,
              ownerRequestStatus: 1,
              updatedAt: "2026-01-03T00:00:00.000Z",
              profile: { fullName: "Tran Chu Phong", phoneNumber: "0900000010" },
              application: {
                id: 50,
                businessName: "StayHub Villa Da Lat",
                businessAddress: "12 Tran Phu, Da Lat",
                identityDocUrl: "https://example.test/doc.pdf",
                description: "Homestay nghi duong",
                status: 1,
                rejectReason: null,
              },
            },
          ],
          meta: { page: 1, limit: 10, total: 1, totalPages: 1 },
        },
      });
      return;
    }
    return route.fallback();
  });

  let ownerStatusPayload: unknown = null;
  await page.route("**/admin/owners/10/status", async (route) => {
    if (route.request().resourceType() !== "xhr") return route.fallback();
    ownerStatusPayload = route.request().postDataJSON();
    await route.fulfill({
      json: { id: 10, ownerRequestStatus: 3 },
    });
  });

  await page.goto("/login");
  await page
    .getByPlaceholder("admin@stayhub.vn hoặc tài khoản chủ cơ sở")
    .fill("admin@example.test");
  await page.getByPlaceholder("Nhập mật khẩu").fill("MockTest1");
  await page.getByRole("button", { name: "Đăng nhập hệ thống" }).click();
  await expect(page).toHaveURL(/\/admin\/dashboard$/);

  await page.goto("/admin/users");
  await expect(page.getByText("Nguyen Van Khach")).toBeVisible();
  const adminRow = page.getByRole("row", { name: /Admin E2E/ });
  await expect(adminRow.getByLabel("Khóa tài khoản")).toBeDisabled();

  const customerRow = page.getByRole("row", { name: /Nguyen Van Khach/ });
  await customerRow.getByLabel("Khóa tài khoản").click();
  await page
    .getByPlaceholder("Lý do khóa tài khoản (không bắt buộc)")
    .fill("Vi pham chinh sach");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Khóa tài khoản" })
    .click();
  await expect
    .poll(() => userStatusPayload)
    .toEqual({ status: 2, reason: "Vi pham chinh sach" });

  await page.goto("/admin/owners");
  await expect(page.getByText("Tran Chu Phong")).toBeVisible();
  const ownerRow = page.getByRole("row", { name: /Tran Chu Phong/ });
  await ownerRow.getByLabel("Xem hồ sơ").click();
  await expect(page.getByText("StayHub Villa Da Lat")).toBeVisible();
  await page
    .getByRole("dialog", { name: "Hồ sơ chủ phòng" })
    .getByRole("button", { name: /Từ chối/ })
    .click();
  await page
    .getByPlaceholder("Nhập lý do từ chối (bắt buộc)")
    .fill("Thieu giay phep kinh doanh");
  await page
    .getByRole("dialog", { name: "Từ chối hồ sơ chủ phòng" })
    .getByRole("button", { name: "Từ chối" })
    .click();
  await expect
    .poll(() => ownerStatusPayload)
    .toEqual({
      status: "rejected",
      rejectReason: "Thieu giay phep kinh doanh",
    });
});

test("Admin removes the owner role once nothing is left to do", async ({ page }) => {
  const none = { count: 0, amount: 0 };
  let openBookings = 1;
  let isOwner = true;
  const sent: unknown[] = [];
  await open(page, admin, "/admin/owners", {
    "GET /admin/owners": () =>
      pageOf(
        isOwner
          ? [
              {
                id: 10,
                email: "chu@example.test",
                userRole: 1,
                ownerRequestStatus: 2,
                updatedAt: "2026-12-03T00:00:00.000Z",
                profile: { fullName: "Trần Chủ", phoneNumber: "0900000010" },
              },
            ]
          : [],
      ),
    "GET /admin/owners/10/revocation": () => ({
      canRevoke: openBookings === 0,
      openBookings,
      processingPayouts: none,
      payablePayouts: none,
      payoutsWithoutAccount: { count: 1, amount: 150_000 },
      activeLocations: 2,
    }),
    "POST /admin/owners/10/revoke": (request) => {
      sent.push(request.postDataJSON());
      isOwner = false;
      return { id: 10, userRole: 2, hiddenLocations: 2 };
    },
  });

  await page.getByRole("row", { name: /Trần Chủ/ }).getByLabel("Gỡ vai trò").click();
  const dialog = page.getByRole("dialog", { name: "Gỡ vai trò chủ phòng" });
  await expect(dialog.getByText("1 đơn chưa kết thúc")).toBeVisible();
  await expect(dialog.getByText(/Còn nợ 1 khoản, tổng 150\.000/)).toBeVisible();
  await expect(dialog.getByLabel("Lý do")).toHaveCount(0);

  openBookings = 0;
  await press(page, "Kiểm tra lại");
  await expect(dialog.getByText("2 địa điểm đang bật sẽ bị ẩn.")).toBeVisible();
  await dialog.getByLabel("Lý do").fill("Cung cấp thông tin sai");
  await dialog.getByRole("button", { name: "Gỡ vai trò" }).click();

  await expect(page.getByText("Đã gỡ vai trò chủ phòng. Đã ẩn 2 địa điểm.")).toBeVisible();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole("row", { name: /Trần Chủ/ })).toHaveCount(0);
  expect(sent).toEqual([{ reason: "Cung cấp thông tin sai" }]);
});

test("Admin goes from what blocks the removal to the owner's bookings", async ({ page }) => {
  const none = { count: 0, amount: 0 };
  await open(page, admin, "/admin/owners", {
    "GET /admin/owners": () =>
      pageOf([
        {
          id: 10,
          email: "chu@example.test",
          userRole: 1,
          ownerRequestStatus: 2,
          updatedAt: "2026-12-03T00:00:00.000Z",
          profile: { fullName: "Trần Chủ", phoneNumber: "0900000010" },
        },
      ]),
    "GET /admin/owners/10/revocation": () => ({
      canRevoke: false,
      openBookings: 1,
      processingPayouts: none,
      payablePayouts: none,
      payoutsWithoutAccount: none,
      activeLocations: 2,
    }),
  });
  await page.getByRole("row", { name: /Trần Chủ/ }).getByLabel("Gỡ vai trò").click();
  await page.getByRole("link", { name: "Xem đơn" }).click();
  await expect(page).toHaveURL(/\/admin\/bookings\?search=/);
  await expect(page.getByPlaceholder("Tìm mã đơn, khách, chủ cơ sở...")).toHaveValue("Trần Chủ");
});
