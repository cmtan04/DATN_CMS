import { expect, test, type Page } from "@playwright/test";
import type { NotificationItem } from "../src/shared/types";

test.setTimeout(60_000);

const admin = { id: 8, email: "admin@example.test", userRole: 0 };
const owner = { id: 9, email: "owner@example.test", userRole: 1 };

const notice = (id: number, title: string, options: Partial<NotificationItem> = {}) => ({
  id, title, message: "Nội dung thử nghiệm", userId: admin.id, type: "GENERAL",
  isRead: false, createdAt: "2026-12-18T01:02:03Z", updatedAt: "2026-12-18T01:02:03Z", ...options,
});

function bell(page: Page) {
  return page.getByRole("button", { name: "Thông báo", exact: true });
}

async function mockSession(page: Page) {
  await page.addInitScript(() => {
    class TestEventSource extends EventTarget {
      static CLOSED = 2;
      readyState = 1;
      onopen: (() => void) | null = null;
      onmessage: ((event: MessageEvent<string>) => void) | null = null;
      onerror: (() => void) | null = null;

      constructor() {
        super();
        Object.assign(window, {
          uc02Emit: (value: unknown) => this.onmessage?.(
            new MessageEvent("message", { data: JSON.stringify(value) }),
          ),
          uc02Reopen: () => this.onopen?.(),
        });
        setTimeout(() => this.onopen?.(), 0);
      }

      close() { this.readyState = TestEventSource.CLOSED; }
    }

    Object.assign(window, { EventSource: TestEventSource });
  });
  await page.route("**/auth/sign-in", async (route) => {
    const { email } = route.request().postDataJSON() as { email: string };
    await route.fulfill({ json: { accessToken: email, refreshToken: "test-refresh" } });
  });
  await page.route("**/users/me", async (route) => {
    const account = route.request().headers().authorization === `Bearer ${owner.email}` ? owner : admin;
    await route.fulfill({ json: { ...account, profile: { fullName: account.email } } });
  });
  await page.route("**/auth/logout", async (route) => {
    await route.fulfill({ json: { message: "Logged out" } });
  });
  for (const role of ["admin", "owner"]) {
    await page.route(`**/${role}/**`, async (route) => {
      if (route.request().resourceType() !== "xhr") return route.fallback();
      await route.fulfill({ json: { data: [], meta: { total: 0, page: 1, limit: 10, totalPages: 0 } } });
    });
  }
}

async function signIn(page: Page, email = admin.email) {
  await page.goto("/login");
  await page.getByPlaceholder("admin@stayhub.vn hoặc tài khoản chủ cơ sở").fill(email);
  await page.getByPlaceholder("Nhập mật khẩu").fill("MockTest1");
  await page.getByRole("button", { name: "Đăng nhập hệ thống" }).click();
  await expect(page).toHaveURL(/\/(admin|owner)\/dashboard$/);
}

function mockList(page: Page, getItems: () => NotificationItem[], shouldFail = () => false) {
  return page.route((url) => url.pathname === "/notifications/me", async (route) => {
    if (shouldFail()) return route.fulfill({ status: 503, json: { message: "Unavailable" } });
    const items = getItems();
    const data = new URL(route.request().url()).searchParams.get("includeUnreadCount") === "true"
      ? { items, unreadCount: items.filter((item) => !item.isRead).length }
      : items;
    await route.fulfill({ json: data });
  });
}

test("shows load failure and retry, then ordered notices and their count in either sidebar layout", async ({ page }) => {
  await mockSession(page);
  let unavailable = true;
  await mockList(page, () => [notice(2, "Mục mới"), notice(1, "Mục cũ", { type: "FUTURE" })], () => unavailable);
  await signIn(page);
  await bell(page).click();
  const retry = page.getByRole("button", { name: "Thử lại" });
  await expect(retry).toBeVisible();

  unavailable = false;
  await retry.press("Enter");
  await expect(bell(page).locator(".ant-badge-count")).toHaveText("2");
  const rows = page.getByRole("button", { name: /Mục mới|Mục cũ/ });
  await expect(rows).toHaveCount(2);
  await expect(rows.first()).toContainText("Mục mới");
  await expect(rows.last()).toContainText("Chung");

  await page.getByRole("button", { name: "Thu gọn sidebar" }).click();
  await bell(page).press("Enter");
  await expect(page.getByRole("button", { name: /Mục cũ/ })).toBeVisible();
});

test("keeps the page on a read error, then updates once and opens the Admin shortcut", async ({ page }) => {
  await mockSession(page);
  const request = notice(3, "Yêu cầu hồ sơ", { type: "OWNER_APPLICATION_SUBMITTED" });
  let items = [request];
  let attempts = 0;
  await mockList(page, () => items);
  await page.route("**/notifications/3/read", async (route) => {
    attempts++;
    if (attempts === 1) return route.fulfill({ status: 403, json: { message: "Forbidden" } });
    const updated = { ...request, isRead: true };
    items = [updated];
    await route.fulfill({ json: updated });
  });
  await signIn(page);
  await bell(page).click();
  const item = page.getByRole("button", { name: /Yêu cầu hồ sơ/ });
  await item.click();
  await expect(page.getByText(/Không thể đánh dấu thông báo/)).toBeVisible();
  await expect(page).toHaveURL(/\/admin\/dashboard$/);
  await expect(bell(page).locator(".ant-badge-count")).toHaveText("1");

  await item.click();
  await expect(page).toHaveURL(/\/admin\/owners$/);
  await expect(bell(page).locator(".ant-badge-count")).toHaveCount(0);
  await page.getByRole("menuitem", { name: "Dashboard" }).click();
  await expect(item).toBeHidden();
  await bell(page).click();
  await item.click();
  await expect(page).toHaveURL(/\/admin\/owners$/);
  expect(attempts).toBe(2);
});

test("marks all as read with one click, after an error too, and stays on the page", async ({ page }) => {
  await mockSession(page);
  let items = [
    ...Array.from({ length: 12 }, (_, i) => notice(20 - i, `Mục ${20 - i}`)),
    notice(1, "Đã đọc từ trước", { isRead: true }),
  ];
  let attempts = 0;
  await mockList(page, () => items);
  await page.route("**/notifications/read-all", async (route) => {
    if (route.request().method() !== "PATCH") return route.fallback();
    attempts++;
    if (attempts === 1) return route.fulfill({ status: 404, json: { message: "Cannot PATCH" } });
    items = items.map((item) => ({ ...item, isRead: true }));
    await route.fulfill({ json: { updated: 12 } });
  });
  await signIn(page);
  await bell(page).click();
  const markAll = page.getByRole("button", { name: "Đánh dấu tất cả là đã đọc" });
  // Outside the part that scrolls.
  await page.getByText("Đã đọc từ trước").scrollIntoViewIfNeeded();
  await expect(markAll).toBeInViewport();

  await markAll.click();
  await expect(page.getByText("Không thể đánh dấu tất cả là đã đọc. Vui lòng thử lại.")).toBeVisible();
  await expect(bell(page).locator(".ant-badge-count")).toHaveText("12");

  await markAll.press("Enter");
  await expect(markAll).toHaveCount(0);
  await expect(bell(page).locator(".ant-badge-count")).toHaveCount(0);
  await expect(page.locator(".cms-notification-list__unread")).toHaveCount(0);
  await expect(page.locator(".cms-notification-panel")).toBeFocused();
  await expect(page).toHaveURL(/\/admin\/dashboard$/);
  expect(attempts).toBe(2);

  items = [notice(30, "Mục mới"), ...items];
  await page.evaluate((item) => {
    (window as unknown as { uc02Emit: (value: unknown) => void }).uc02Emit(item);
  }, items[0]);
  await expect(markAll).toBeVisible();
  await expect(bell(page).locator(".ant-badge-count")).toHaveText("1");
});

test("recovers the missed notification, deduplicates delivery and clears data on account change", async ({ page }) => {
  await mockSession(page);
  const live = notice(4, "Thông báo trực tiếp");
  const missed = notice(5, "Thông báo bị lỡ");
  let items: NotificationItem[] = [];
  await page.route((url) => url.pathname === "/notifications/me", async (route) => {
    const ownerRequest = route.request().headers().authorization === `Bearer ${owner.email}`;
    const current = ownerRequest ? [] : items;
    const body = new URL(route.request().url()).searchParams.has("includeUnreadCount")
      ? { items: current, unreadCount: current.length }
      : current;
    await route.fulfill({ json: body });
  });
  await signIn(page);
  await bell(page).click();
  await expect(page.getByText("Chưa có thông báo.")).toBeVisible();
  items = [live];
  await page.evaluate((item) => {
    const { uc02Emit } = window as unknown as { uc02Emit: (value: unknown) => void };
    uc02Emit(item);
    uc02Emit(item);
  }, live);
  await expect(page.getByRole("button", { name: /Thông báo trực tiếp/ })).toHaveCount(1);
  await expect(bell(page).locator(".ant-badge-count")).toHaveText("1");

  items = [missed, live];
  await page.evaluate(() => (window as unknown as { uc02Reopen: () => void }).uc02Reopen());
  await expect(page.getByRole("button", { name: /Thông báo bị lỡ/ })).toBeVisible();
  await expect(bell(page).locator(".ant-badge-count")).toHaveText("2");

  await bell(page).click();
  await page.getByRole("button", { name: "Đăng xuất" }).click();
  await page.locator(".ant-modal-confirm").getByRole("button", { name: "Đăng xuất" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await signIn(page, owner.email);
  await bell(page).click();
  await expect(page.getByText("Chưa có thông báo.")).toBeVisible();
  await expect(page.getByRole("button", { name: /Thông báo trực tiếp|Thông báo bị lỡ/ })).toHaveCount(0);
});
