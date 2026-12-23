import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import { startUc02Backend } from "./helpers/uc02-live-db";

test.skip(process.env.LIVE_E2E !== "1", "Requires the UC-02 backend and a disposable local MySQL schema");
test.use({ trace: "off", video: "off", screenshot: "off" });
test.setTimeout(105_000);

let backend: Awaited<ReturnType<typeof startUc02Backend>>;
const baseUrl = process.env.VITE_API_BASE_URL ?? "";
const isStream = (url: string) => new URL(url).origin === baseUrl &&
  new URL(url).pathname.startsWith("/notifications/stream/");

test.beforeAll(async () => { backend = await startUc02Backend(); });
test.afterAll(async () => { await backend?.close(); });

async function login(page: Page, email: string, role: "admin" | "owner") {
  await page.goto("/login");
  await page.getByPlaceholder("admin@stayhub.vn hoặc tài khoản chủ cơ sở").fill(email);
  await page.getByPlaceholder("Nhập mật khẩu").fill(backend.password);
  const opened = page.waitForResponse((response) => isStream(response.url()) && response.status() === 200);
  await page.getByRole("button", { name: "Đăng nhập hệ thống" }).click();
  await expect(page).toHaveURL(new RegExp("/" + role + "/dashboard$"));
  const stream = await opened;
  expect(new URL(stream.url()).searchParams.get("audience")).toBe("cms");
}

async function signInApi(request: APIRequestContext, email: string, audience: "client" | "cms") {
  const response = await request.post(baseUrl + "/auth/sign-in", {
    data: { email, password: backend.password, audience },
  });
  expect(response.status()).toBe(200);
  return (await response.json() as { accessToken: string }).accessToken;
}

async function submitApplication(request: APIRequestContext, token: string) {
  const response = await request.post(baseUrl + "/users/me/owner-request", {
    headers: { Authorization: "Bearer " + token },
    data: { businessName: "E2E CMS UC-02", businessAddress: "123 E2E Test Street" },
  });
  expect(response.status()).toBe(201);
}

test("opens real CMS notifications, persists reads, and recovers missed events through MySQL", async ({
  page, request, context,
}, testInfo) => {
  const [first, second, third] = backend.applicants;
  const firstToken = await signInApi(request, first.email, "client");
  const secondToken = await signInApi(request, second.email, "client");
  const thirdToken = await signInApi(request, third.email, "client");
  const adminToken = await signInApi(request, backend.admin.email, "cms");

  await login(page, backend.admin.email, "admin");
  const bell = page.getByRole("button", { name: "Thông báo", exact: true });
  await bell.click();
  await expect(page.getByText("Chưa có thông báo.")).toBeVisible();

  const application = page.getByRole("button", { name: /Yêu cầu đăng ký Chủ cơ sở mới/ });
  const start = performance.now();
  await submitApplication(request, firstToken);
  await application.waitFor({ state: "visible", timeout: 1000 });
  const latency = performance.now() - start;
  expect(latency).toBeLessThan(1000);
  console.log(`CMS live UC-02 stable request-to-visible: ${latency.toFixed(0)} ms`);
  await expect(bell.locator(".ant-badge-count")).toHaveText("1");
  await testInfo.attach("cms-unread-notification", { body: await page.screenshot(), contentType: "image/png" });

  await application.click();
  await expect(page).toHaveURL(/\/admin\/owners$/);
  await expect(bell.locator(".ant-badge-count")).toHaveCount(0);
  const reloadedStream = page.waitForResponse((response) => isStream(response.url()) && response.status() === 200);
  await page.reload();
  await reloadedStream;
  await bell.click();
  await expect(application).toBeVisible();
  await expect(bell.locator(".ant-badge-count")).toHaveCount(0);

  await context.setOffline(true);
  expect(await backend.disconnectStreams()).toBeGreaterThan(0);
  await submitApplication(request, secondToken);
  await expect(application).toHaveCount(1);
  const reconnect = page.waitForResponse((response) => isStream(response.url()) && response.status() === 200);
  await context.setOffline(false);
  await reconnect;
  await expect(application).toHaveCount(2);
  await expect(bell.locator(".ant-badge-count")).toHaveText("1");

  await submitApplication(request, thirdToken);
  await expect(application).toHaveCount(3);
  await expect(bell.locator(".ant-badge-count")).toHaveText("2");

  const decision = await request.patch(baseUrl + "/admin/owners/" + first.id + "/status", {
    headers: { Authorization: "Bearer " + adminToken },
    data: { status: "approved" },
  });
  expect(decision.status()).toBe(200);

  await page.getByRole("button", { name: "Đánh dấu tất cả là đã đọc" }).click();
  await expect(bell.locator(".ant-badge-count")).toHaveCount(0);
  const saved = await request.get(baseUrl + "/notifications/me?includeUnreadCount=true", {
    headers: { Authorization: "Bearer " + adminToken },
  });
  expect((await saved.json() as { unreadCount: number }).unreadCount).toBe(0);

  await bell.click();
  await page.getByRole("button", { name: "Đăng xuất" }).click();
  await page.locator(".ant-modal-confirm").getByRole("button", { name: "Đăng xuất" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await login(page, first.email, "owner");
  await bell.click();
  // The decision is for the web and the app only (be-datn spec 019).
  await expect(page.getByText("Chưa có thông báo.")).toBeVisible();
  await expect(application).toHaveCount(0);
  await expect(bell.locator(".ant-badge-count")).toHaveCount(0);

  const logoutResponse = page.waitForResponse((response) => new URL(response.url()).pathname === "/auth/logout");
  await bell.click();
  await page.getByRole("button", { name: "Đăng xuất" }).click();
  await page.locator(".ant-modal-confirm").getByRole("button", { name: "Đăng xuất" }).click();
  expect((await logoutResponse).status()).toBe(200);
  await expect(page).toHaveURL(/\/login$/);
});
