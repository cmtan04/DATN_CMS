import { fork, type ChildProcess } from "node:child_process";
import { once } from "node:events";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test, type APIRequestContext } from "@playwright/test";

test.skip(
  process.env.LIVE_E2E !== "1",
  "Requires the built UC-05 backend and local MySQL 3306",
);
test.use({ trace: "off", video: "off", screenshot: "off" });
test.setTimeout(90_000);

interface ReadyMsg {
  type: "ready";
  owner: { id: number; email: string };
  customer: { id: number; email: string };
  password: string;
  bookingCode: string;
  bookingId: number;
  laterBookingCode: string;
}
type Msg =
  | ReadyMsg
  | { type: "status"; row: { status: number; checkedInAt: string | null; checkedOutAt: string | null } | null }
  | { type: "cleaned" }
  | { type: "failed"; phase: string; code?: string };

const baseUrl = process.env.VITE_API_BASE_URL || "http://127.0.0.1:8089";
const beRoot = resolve(process.env.UC05_BE_WORKTREE || resolve(process.cwd(), "../be-datn"));

function waitMsg<T extends Msg["type"]>(child: ChildProcess, type: T, timeout = 45_000) {
  return new Promise<Extract<Msg, { type: T }>>((res, rej) => {
    const timer = setTimeout(() => done(new Error("IPC timeout: " + type)), timeout);
    const onMsg = (m: Msg) => {
      if (m.type === "failed") done(new Error(m.phase + " " + (m.code || "")));
      else if (m.type === type) done(undefined, m as Extract<Msg, { type: T }>);
    };
    const onExit = (code: number | null) => done(new Error("Fixture exited: " + code));
    const done = (err?: Error, val?: Extract<Msg, { type: T }>) => {
      clearTimeout(timer);
      child.off("message", onMsg);
      child.off("exit", onExit);
      if (err) rej(err);
      else if (val) res(val);
    };
    child.on("message", onMsg);
    child.once("exit", onExit);
  });
}

// One backend on one port serves every test of this file.
test.describe.configure({ mode: "serial" });

let child: ChildProcess;
let fixture: ReadyMsg;

test.beforeAll(async () => {
  child = fork(
    fileURLToPath(new URL("./helpers/uc05-live-backend.cjs", import.meta.url)),
    [],
    {
      cwd: beRoot,
      env: { ...process.env, VITE_API_BASE_URL: baseUrl },
      stdio: ["ignore", "pipe", "pipe", "ipc"],
    },
  );
  fixture = await waitMsg(child, "ready", 60_000);
});

test.afterAll(async () => {
  if (!child) return;
  const cleaned = waitMsg(child, "cleaned", 20_000);
  const exited = once(child, "exit");
  child.send("stop");
  await cleaned;
  await exited;
});

async function getBookingRow() {
  const statusPromise = waitMsg(child, "status", 10_000);
  child.send({ type: "get-status", bookingId: fixture.bookingId });
  return (await statusPromise).row;
}

test("checks in with signed STH1 QR token, blocks duplicate, and completes check-out against real BE+MySQL", async ({
  page,
  request,
}) => {
  const custSignIn = await request.post(`${baseUrl}/auth/sign-in`, {
    data: { email: fixture.customer.email, password: fixture.password, audience: "client" },
  });
  expect(custSignIn.status()).toBe(200);
  const { accessToken: customerToken } = (await custSignIn.json()) as { accessToken: string };

  const ticketRes = await request.get(`${baseUrl}/booking/${fixture.bookingCode}/ticket`, {
    headers: { Authorization: `Bearer ${customerToken}` },
  });
  expect(ticketRes.status()).toBe(200);
  const { qrTicketToken } = (await ticketRes.json()) as { qrTicketToken: string };
  expect(qrTicketToken.startsWith("STH1.")).toBe(true);

  await page.goto("/login");
  await page.getByPlaceholder("admin@stayhub.vn hoặc tài khoản chủ cơ sở").fill(fixture.owner.email);
  await page.getByPlaceholder("Nhập mật khẩu").fill(fixture.password);
  await page.getByRole("button", { name: "Đăng nhập hệ thống" }).click();
  await expect(page).toHaveURL(/\/owner\/dashboard$/);

  await page.goto("/owner/bookings");
  await page.getByRole("button", { name: /Quét QR Check-in/i }).click();
  const dialog = page.getByRole("dialog");
  const input = dialog.getByPlaceholder(/BK-XXXXXX/i);

  await input.fill(qrTicketToken);
  await dialog.getByRole("button", { name: /Xác nhận Check-in/i }).click();
  await expect(dialog.getByText(/Đã xác nhận Check-in thành công cho vé QR/i)).toBeVisible();
  expect((await getBookingRow())?.status).toBe(5);

  // Duplicate check-in -> 409
  await input.fill(qrTicketToken);
  await dialog.getByRole("button", { name: /Xác nhận Check-in/i }).click();
  await expect(dialog.getByRole("alert")).toBeVisible();

  // Check-out with bookingCode -> status 4
  await dialog.getByText("Trả phòng (Check-out)").click();
  await input.fill(fixture.bookingCode);
  await dialog.getByRole("button", { name: /Xác nhận Check-out/i }).click();
  await expect(dialog.getByText(new RegExp(`Đã hoàn tất Check-out cho đơn ${fixture.bookingCode}`))).toBeVisible();
  expect((await getBookingRow())?.status).toBe(4);
});

async function createHourlyOnlyPlace(request: APIRequestContext) {
  const signIn = await request.post(`${baseUrl}/auth/sign-in`, {
    data: { email: fixture.owner.email, password: fixture.password, audience: "cms" },
  });
  const { accessToken } = (await signIn.json()) as { accessToken: string };
  const types = await request.get(`${baseUrl}/locations/location-types`);
  const [{ id: locationTypeId }] = (await types.json()) as { id: number }[];
  const created = await request.post(`${baseUrl}/owner/location`, {
    headers: { Authorization: `Bearer ${accessToken}` },
    data: {
      name: "E2E Hourly Room",
      price: 150000,
      priceUnit: "VND/giờ",
      hourlyPrice: 150000,
      area: 20,
      maxGuestCount: 4,
      quantity: 2,
      locationTypeId,
      media: [{ type: "image", url: "https://example.com/a.jpg" }],
      address: {
        fullAddress: "1 Test",
        province: "Hà Nội",
        district: "Tây Hồ",
        country: "Việt Nam",
        lat: 21,
        lng: 105,
      },
    },
  });
  expect(created.status()).toBe(201);
  return ((await created.json()) as { id: number }).id;
}

test("keeps an hourly-only place hourly-only when it is edited", async ({ page, request }) => {
  const id = await createHourlyOnlyPlace(request);
  await page.goto("/login");
  await page.getByPlaceholder("admin@stayhub.vn hoặc tài khoản chủ cơ sở").fill(fixture.owner.email);
  await page.getByPlaceholder("Nhập mật khẩu").fill(fixture.password);
  await page.getByRole("button", { name: "Đăng nhập hệ thống" }).click();
  await expect(page).toHaveURL(/\/owner\/dashboard$/);

  await page.goto("/owner/locations");
  const row = page.getByRole("row").filter({ hasText: "E2E Hourly Room" });
  await expect(row.getByText(/150\.000.*\/ giờ/)).toBeVisible();
  await expect(row.getByText(/\/ đêm/)).toHaveCount(0);

  await row.getByRole("button", { name: "edit" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByLabel("Đơn giá theo đêm (VND)")).toBeDisabled();
  const saved = page.waitForResponse(
    (r) => r.url().endsWith(`/owner/location/${id}`) && r.request().method() === "PATCH",
  );
  await dialog.getByRole("button", { name: "Lưu thay đổi" }).click();
  expect((await saved).status()).toBe(200);

  const detail = await request.get(`${baseUrl}/locations/${id}`);
  expect(await detail.json()).toMatchObject({ hourlyPrice: 150000, nightlyPrice: null });
});

test("shows the bookings of another month in the calendar", async ({ page }) => {
  // The booked stay is in May 2030, so the page is opened a month earlier.
  await page.clock.setFixedTime(new Date("2030-04-15T03:00:00Z"));
  await page.goto("/login");
  await page.getByPlaceholder("admin@stayhub.vn hoặc tài khoản chủ cơ sở").fill(fixture.owner.email);
  await page.getByPlaceholder("Nhập mật khẩu").fill(fixture.password);
  await page.getByRole("button", { name: "Đăng nhập hệ thống" }).click();
  await expect(page).toHaveURL(/\/owner\/dashboard$/);
  await page.goto("/owner/calendar");
  await page.locator('td[title="2030-05-02"]').click();
  await expect(page.getByRole("dialog").getByText(fixture.laterBookingCode)).toBeVisible();
});
