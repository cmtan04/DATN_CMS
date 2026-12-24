import { expect, test, type Page } from "@playwright/test";
import { admin, open, pageOf, press, refuse } from "./helpers/mock-api";

const request = {
  id: 5,
  message: "Tôi đã sửa",
  status: "PENDING",
  rejectReason: null as string | null,
  createdAt: "2026-12-23T04:00:00.000Z",
  decidedAt: null,
};
const person = {
  id: 9,
  fullName: "Khách Bị Khóa",
  email: "khach@example.test",
  phoneNumber: "0900000009",
  userRole: 2,
  status: 2,
  lockReason: "Đăng nội dung sai",
  lockedAt: "2026-12-23T03:00:00.000Z",
};

const noSidewaysScroll = (page: Page) =>
  expect
    .poll(() =>
      page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
    )
    .toBeLessThanOrEqual(0);

for (const colorScheme of ["light", "dark"] as const) {
  test(`a locked person asks on the sign-in page with the keyboard only (${colorScheme})`, async ({ page }) => {
    let unlockRequest: typeof request | null = {
      ...request,
      status: "REJECTED",
      rejectReason: "Chưa nêu đã sửa gì",
    };
    let sent: unknown;
    await page.addInitScript((mode) => localStorage.setItem("stayhub-cms-theme", mode), colorScheme);
    await page.emulateMedia({ colorScheme });
    await page.setViewportSize({ width: 375, height: 800 });
    await page.route("**/auth/**", async (route) => {
      const call = route.request();
      if (!["xhr", "fetch"].includes(call.resourceType())) return route.continue();
      if (call.url().endsWith("/auth/unlock-requests")) {
        sent = call.postDataJSON();
        unlockRequest = { ...request, message: "Đã gỡ nội dung" };
        return route.fulfill({ status: 201, json: unlockRequest });
      }
      return route.fulfill({
        status: 401,
        json: {
          code: "AUTH_ACCOUNT_BLOCKED",
          message: "Tài khoản đã bị khóa",
          lock: { reason: person.lockReason, lockedAt: person.lockedAt, unlockRequest },
        },
      });
    });
    await page.goto("/login");
    await page.getByPlaceholder("admin@stayhub.vn hoặc tài khoản chủ cơ sở").fill(person.email);
    await page.getByPlaceholder("Nhập mật khẩu").fill("MockTest1");
    await page.keyboard.press("Enter");

    const blocked = page.getByRole("region", { name: "Tài khoản bị khóa" });
    await expect(blocked).toBeFocused();
    await expect(blocked.getByText(/Đăng nội dung sai/)).toBeVisible();
    await expect(blocked.getByText(/Chưa nêu đã sửa gì/)).toBeVisible();
    await noSidewaysScroll(page);

    await page.keyboard.press("Tab");
    await expect(blocked.getByLabel("Lời nhắn cho quản trị viên")).toBeFocused();
    await page.keyboard.type("Đã gỡ nội dung");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    await expect(blocked.getByText(/Đang chờ quản trị viên xử lý/)).toBeVisible();
    expect(sent).toEqual({ email: person.email, password: "MockTest1", message: "Đã gỡ nội dung" });
    expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain("MockTest1");
    expect(page.url()).toMatch(/\/login$/);

    await press(page, "Dùng tài khoản khác");
    await expect(page.getByPlaceholder("admin@stayhub.vn hoặc tài khoản chủ cơ sở")).toBeFocused();
    await expect(page.getByPlaceholder("Nhập mật khẩu")).toHaveValue("");
  });
}

test("an admin comes from the bell, refuses one account and unlocks another", async ({ page }) => {
  const queue = (id: number, fullName: string) => ({ ...request, id, user: { ...person, id: id * 10, fullName } });
  let rows = [queue(5, "Khách Một"), queue(6, "Khách Hai")];
  let rejected: unknown;
  let unlocked: unknown;
  await open(page, admin, "/admin/dashboard", {
    "GET /notifications/me": () => ({
      items: [{ id: 1, type: "ACCOUNT_UNLOCK_REQUESTED", title: "Yêu cầu mở khóa tài khoản", message: "Khách Một xin mở khóa", isRead: true, userId: 1, createdAt: request.createdAt, updatedAt: request.createdAt }],
      unreadCount: 0,
    }),
    "GET /admin/account-unlock-requests": () => pageOf(rows, { pendingCount: rows.length }),
    "PATCH /admin/account-unlock-requests/6/reject": (call) => {
      rejected = call.postDataJSON();
      rows = rows.filter(({ id }) => id !== 6);
      return {};
    },
    "PATCH /admin/users/50/status": (call) => {
      unlocked = call.postDataJSON();
      rows = [];
      return {};
    },
  });
  await page.getByRole("button", { name: "Thông báo" }).first().click();
  await page.getByText("Khách Một xin mở khóa").click();
  await expect(page).toHaveURL(/\/admin\/unlock-requests\?tab=accounts$/);
  const accountTab = page.getByRole("tab", { name: /Tài khoản/ });
  await expect(accountTab.getByText("2 đang chờ")).toBeVisible();

  const second = page.getByRole("row", { name: /Khách Hai/ });
  await second.getByRole("button", { name: "Từ chối" }).click();
  await page.getByLabel("Lý do từ chối").fill("Chưa nêu đã sửa gì");
  await press(page, "Từ chối yêu cầu");
  await expect(second).toHaveCount(0);
  expect(rejected).toEqual({ reason: "Chưa nêu đã sửa gì" });

  await page.getByRole("row", { name: /Khách Một/ }).getByRole("button", { name: "Mở khóa" }).click();
  await page.locator(".ant-modal-confirm").getByRole("button", { name: "Mở khóa" }).click();
  await expect(accountTab.getByText("0 đang chờ")).toBeVisible();
  expect(unlocked).toEqual({ status: 0 });

  // The tabs work from the keyboard.
  await accountTab.focus();
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/admin\/unlock-requests$/);
});

test("locking asks for the reason and keeps it when the API refuses", async ({ page }) => {
  await open(page, admin, "/admin/users", {
    "GET /admin/users": () =>
      pageOf([{ id: 9, email: person.email, userRole: 2, status: 0, createdAt: request.createdAt, profile: { fullName: person.fullName } }]),
    "PATCH /admin/users/9/status": () => refuse(409, "Tài khoản vừa được đổi trạng thái"),
  });
  await page.getByRole("row", { name: /Khách Bị Khóa/ }).getByLabel("Khóa tài khoản").click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Khóa tài khoản" }).click();
  await expect(dialog.getByText("Vui lòng nhập lý do.")).toBeVisible();
  await dialog.getByLabel("Lý do").fill("Spam");
  await dialog.getByRole("button", { name: "Khóa tài khoản" }).click();
  await expect(page.getByText("Tài khoản vừa được đổi trạng thái")).toBeVisible();
  await expect(dialog.getByLabel("Lý do")).toHaveValue("Spam");
});
