import { expect, test, type Page } from "@playwright/test";

const owner = { id: 9, email: "owner@example.test", userRole: 1 };

async function mockOwnerSession(page: Page) {
  await page.route("**/auth/sign-in", async (route) => {
    await route.fulfill({ json: { accessToken: "owner-token", refreshToken: "owner-refresh" } });
  });
  await page.route("**/users/me", async (route) => {
    await route.fulfill({ json: { ...owner, profile: { fullName: "E2E Owner" } } });
  });
  await page.route("**/notifications/me**", async (route) => {
    await route.fulfill({ json: { items: [], unreadCount: 0 } });
  });
  await page.route("**/notifications/stream/**", async (route) => {
    await route.fulfill({ status: 200, contentType: "text/event-stream", body: "" });
  });
  await page.route("**/owner/**", async (route) => {
    if (route.request().resourceType() !== "xhr") return route.fallback();
    await route.fulfill({ json: { data: [], meta: { total: 0, page: 1, limit: 10, totalPages: 0 } } });
  });
}

async function loginAndOpenQrModal(page: Page) {
  await page.goto("/login");
  await page.getByPlaceholder("admin@stayhub.vn hoặc tài khoản chủ cơ sở").fill(owner.email);
  await page.getByPlaceholder("Nhập mật khẩu").fill("MockTest1");
  await page.getByRole("button", { name: "Đăng nhập hệ thống" }).click();
  await expect(page).toHaveURL(/\/owner\/dashboard$/);
  await page.goto("/owner/bookings");
  await page.getByRole("button", { name: /Quét QR Check-in/i }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
}

test("hides demo tag, sends split check-in payloads, surfaces errors, and validates check-out", async ({
  page,
}) => {
  await mockOwnerSession(page);
  const checkInBodies: unknown[] = [];
  const completeBodies: unknown[] = [];
  let checkInAttempt = 0;

  await page.route("**/booking/check-in", async (route) => {
    checkInAttempt += 1;
    checkInBodies.push(route.request().postDataJSON());
    if (checkInAttempt === 3) {
      return route.fulfill({
        status: 409,
        json: { message: "Booking is already checked in" },
      });
    }
    await route.fulfill({
      status: 200,
      json: {
        bookingId: 10,
        bookingCode: "BK-UC05",
        status: 5,
        checkedInAt: "2026-12-21T10:00:00.000Z",
        checkedOutAt: null,
        message: "Check-in successful",
      },
    });
  });

  await page.route("**/booking/complete", async (route) => {
    completeBodies.push(route.request().postDataJSON());
    await route.fulfill({
      status: 200,
      json: {
        bookingId: 10,
        bookingCode: "BK-UC05",
        status: 4,
        checkedInAt: "2026-12-21T10:00:00.000Z",
        checkedOutAt: "2026-12-21T12:00:00.000Z",
        message: "Check-out successful",
      },
    });
  });

  await loginAndOpenQrModal(page);
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText("SHB-20261221-01")).toHaveCount(0);

  const input = dialog.getByPlaceholder(/BK-XXXXXX/i);
  await input.fill("STH1.mockpayload.mocksignature");
  await dialog.getByRole("button", { name: /Xác nhận Check-in/i }).click();
  await expect(dialog.getByText(/Đã xác nhận Check-in thành công cho vé QR/i)).toBeVisible();

  await input.fill("BK-UC05");
  await dialog.getByRole("button", { name: /Xác nhận Check-in/i }).click();
  await expect(dialog.getByText(/Đã xác nhận Check-in thành công cho đơn BK-UC05/i)).toBeVisible();

  await input.fill("BK-UC05");
  await dialog.getByRole("button", { name: /Xác nhận Check-in/i }).click();
  await expect(dialog.getByText("Booking is already checked in")).toBeVisible();

  await dialog.getByText("Trả phòng (Check-out)").click();
  await input.fill("STH1.mockpayload.mocksignature");
  await dialog.getByRole("button", { name: /Xác nhận Check-out/i }).click();
  await expect(dialog.getByText(/Vui lòng nhập mã đặt phòng/i)).toBeVisible();
  expect(completeBodies).toHaveLength(0);

  await input.fill("BK-UC05");
  await dialog.getByRole("button", { name: /Xác nhận Check-out/i }).click();
  await expect(dialog.getByText(/Đã hoàn tất Check-out cho đơn BK-UC05/i)).toBeVisible();

  expect(checkInBodies).toEqual([
    { qrToken: "STH1.mockpayload.mocksignature" },
    { bookingCode: "BK-UC05" },
    { bookingCode: "BK-UC05" },
  ]);
  expect(completeBodies).toEqual([{ bookingCode: "BK-UC05" }]);
});
