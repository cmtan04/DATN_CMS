import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { LiveBackend, signInAs } from "./helpers/live-backend";
import { press } from "./helpers/mock-api";

test.skip(
  process.env.LIVE_E2E !== "1",
  "Requires built be-datn (BE_WORKTREE) and local MySQL 3306",
);
test.use({ trace: "off", video: "off", screenshot: "off", actionTimeout: 10_000 });
test.describe.configure({ mode: "serial" });
test.setTimeout(90_000);

type Account = { id: number; email: string };
interface Ready {
  type: "ready";
  admin: Account;
  owner: Account;
  password: string;
  reportPlaces: Record<"first" | "second" | "foreign", number>;
}

const live = new LiveBackend<Ready>();
let fixture: Ready;
test.beforeAll(async () => {
  test.setTimeout(90_000); // the migrations alone may take half a minute
  fixture = await live.start("./uc08-live-backend.cjs");
});
test.afterAll(() => live.stop());

/** The whole amount: "100.000" is not found in "1.100.000". */
const total = (page: Page, amount: string) =>
  expect(
    page
      .locator(".reports-metric, .kpi-metric-card")
      .filter({ hasText: new RegExp(`^Tổng doanh thu\\s*${amount.replaceAll(".", "\\.")}\\s₫`) }),
  ).toBeVisible();
const pick = async (page: Page, label: string) => {
  await page.getByPlaceholder("Từ ngày").click();
  await page.getByText(label, { exact: true }).click();
};
/** What the file adds up to, and the places in it. */
const file = async (page: Page) => {
  const download = page.waitForEvent("download");
  await press(page, "Xuất báo cáo CSV");
  const text = await readFile(await (await download).path(), "utf8");
  const rows = text
    .split("\r\n")
    .slice(1)
    .map((line) => line.split(",").map((cell) => cell.replaceAll('"', "")));
  return {
    names: rows.map((row) => row[1]).sort(),
    revenue: rows.reduce((sum, row) => sum + Number(row[3]), 0),
  };
};

test("an owner reads and exports each month and place", async ({ page }) => {
  await signInAs(page, fixture.owner.email, fixture.password, "/owner");
  await page.goto("/owner/reports");
  await total(page, "900.000");
  expect(await file(page)).toEqual({ names: ["Nhà Báo Cáo A"], revenue: 900_000 });

  await pick(page, "Tháng trước");
  await total(page, "4.500.000");
  expect(await file(page)).toEqual({
    names: ["Nhà Báo Cáo A", "Nhà Báo Cáo B"],
    revenue: 4_500_000,
  });

  await page.getByRole("combobox", { name: "Địa điểm" }).click();
  await page.getByTitle("Nhà Báo Cáo B").click();
  await total(page, "2.700.000");
  expect(await file(page)).toEqual({ names: ["Nhà Báo Cáo B"], revenue: 2_700_000 });

  await page.reload();
  await total(page, "2.700.000");
  await expect(page.getByTitle("Nhà Báo Cáo B")).toBeVisible();
});

test("a long period is drawn by month, and foreign places stay empty", async ({ page }) => {
  await signInAs(page, fixture.owner.email, fixture.password, "/owner");
  const now = new Date();
  const day = (date: Date) =>
    [date.getFullYear(), date.getMonth() + 1, date.getDate()]
      .map((part) => String(part).padStart(2, "0"))
      .join("-");
  const from = day(new Date(now.getFullYear(), now.getMonth() - 3, 1));
  const period = `fromDate=${from}&toDate=${day(now)}`;
  await page.goto(`/owner/reports?${period}`);
  await total(page, "5.400.000");
  const month = `${String(now.getMonth() + 1).padStart(2, "0")}-${now.getFullYear()}`;
  await expect(page.getByRole("application").getByText(month)).toBeVisible();

  await page.goto(`/owner/reports?${period}&locationId=${fixture.reportPlaces.foreign}`);
  await total(page, "0");
  await expect(page.getByText("Nhà Chủ Khác")).toHaveCount(0);
  expect(await file(page)).toEqual({ names: [], revenue: 0 });
});

test("an admin reads and exports last month of the whole platform", async ({ page }) => {
  await signInAs(page, fixture.admin.email, fixture.password, "/admin");
  await page.goto("/admin/reports");
  await total(page, "100.000");
  await pick(page, "Tháng trước");
  await total(page, "900.000");
  expect(await file(page)).toEqual({
    names: ["Nhà Báo Cáo A", "Nhà Báo Cáo B", "Nhà Chủ Khác"],
    revenue: 900_000,
  });
});

test("the admin dashboard shows the same revenue as the report", async ({ page }) => {
  await signInAs(page, fixture.admin.email, fixture.password, "/admin");
  await page.goto("/admin/dashboard");
  await total(page, "100.000");
  await pick(page, "Tháng trước");
  // The report shows the same amount for last month, see above.
  await total(page, "900.000");
  await expect(page.getByText(/ hồ sơ · \d+ hoàn tiền · \d+ chi trả$/)).toBeVisible();
});

test("type and province give the same numbers on the dashboard, in the report and in the file", async ({
  page,
}) => {
  await signInAs(page, fixture.admin.email, fixture.password, "/admin");
  const choose = async (box: string, option: string) => {
    await page.getByRole("combobox", { name: box }).click();
    await page.locator(".ant-select-item-option", { hasText: option }).click();
  };
  await page.goto("/admin/dashboard");
  await pick(page, "Tháng trước");
  const card = (label: string) =>
    page.locator(".kpi-metric-card", { has: page.getByText(label, { exact: true }) });
  const newAccounts = async () => {
    await expect(card("Khách mới")).toContainText(/1\s*Trong kỳ/);
    await expect(card("Chủ cơ sở mới")).toContainText(/1\s*Trong kỳ/);
  };
  await newAccounts();

  /** The dashboard is open with the filter; reads the report and the file with it too. */
  const everywhere = async (amount: string, names: string[]) => {
    await total(page, amount);
    await newAccounts();
    const { href, search } = new URL(page.url());
    await page.goto(`/admin/reports${search}`);
    await total(page, amount);
    expect(await file(page)).toEqual({ names, revenue: Number(amount.replaceAll(".", "")) });
    await page.goto(href);
    await total(page, amount);
  };
  await choose("Loại hình", "Homestay E2E");
  await everywhere("600.000", ["Nhà Báo Cáo A", "Nhà Chủ Khác"]);
  await choose("Tỉnh", "Đà Nẵng");
  await everywhere("200.000", ["Nhà Báo Cáo A"]);
  await expect(card("Địa điểm")).toContainText(/1\s*Đến nay/);
  await choose("Loại hình", "Tất cả loại hình");
  await everywhere("500.000", ["Nhà Báo Cáo A", "Nhà Báo Cáo B"]);

  await page.goto(`/admin/dashboard?locationTypeId=999999`);
  await total(page, "0");
  await expect(page.getByText("Không thể tải dashboard.")).toHaveCount(0);
});
