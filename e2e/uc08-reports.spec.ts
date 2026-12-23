import { expect, test, type Page } from "@playwright/test";
import { admin, open, owner, press, refuse } from "./helpers/mock-api";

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
  await page.route("**/admin/dashboard**", async (route) => {
    if (route.request().resourceType() !== "xhr") return route.fallback();
    await route.fulfill({
      json: {
        totalUsers: 25,
        totalOwners: 5,
        newUsers: 0,
        newOwners: 0,
        totalLocations: 12,
        totalBookings: 40,
        totalRevenue: 5000000,
        statusCounts,
        series,
        recentBookings: [
          { id: 1, bookingCode: "UC08CODE", status: 6, createdAt: "2026-12-01T03:00:00.000Z", locationName: "UC08 Villa", guestName: "E2E Guest" },
        ],
        pendingQueues: { ownerApplications: 2, refundRequests: 1, ownerPayouts: 0 },
      },
    });
  });
  await page.route("**/admin/reports/overview**", async (route) => {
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

const report = (totalRevenue: number) => ({
  items: totalRevenue
    ? [{ locationId: 10, locationName: "UC08 Villa", bookingCount: 4, totalRevenue }]
    : [],
  totalBookings: totalRevenue ? 4 : 0,
  totalRevenue,
  statusCounts,
  series,
  recentCustomers: [],
});

test("follows the chosen period on screen, after a reload and in the CSV file", async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date("2026-12-23T03:00:00.000Z"));
  const asked: string[] = [];
  let exported = "";
  await open(page, admin, "/admin/reports?fromDate=2026-02-30&toDate=2026-03-01&locationId=9", {
    "GET /admin/reports/overview": (_request, url) => {
      asked.push(url.search);
      return report(url.searchParams.get("fromDate") === "2026-11-01" ? 1_100_000 : 1_200_000);
    },
    "GET /admin/reports/export": (_request, url) => {
      exported = url.search;
      return {};
    },
  });
  // A wrong link opens this month; admins have no place filter.
  const revenue = page.locator(".ant-statistic", { hasText: "Tổng doanh thu" });
  await expect(revenue).toContainText("1.200.000");
  expect(asked).toEqual(["?fromDate=2026-12-01&toDate=2026-12-23"]);
  await expect(page.getByLabel("Địa điểm")).toHaveCount(0);

  await page.getByPlaceholder("Từ ngày").click();
  await page.getByText("Tháng trước", { exact: true }).click();
  await expect(revenue).toContainText("1.100.000");
  await expect(page).toHaveURL(/fromDate=2026-11-01&toDate=2026-11-30/);
  expect(asked).toHaveLength(2);

  await page.reload();
  await expect(revenue).toContainText("1.100.000");
  await expect(page.getByPlaceholder("Đến ngày")).toHaveValue("30/11/2026");

  const download = page.waitForEvent("download");
  await press(page, "Xuất báo cáo CSV");
  expect((await download).suggestedFilename()).toBe(
    "admin-revenue-report_2026-11-01_2026-11-30.csv",
  );
  expect(exported).toBe("?fromDate=2026-11-01&toDate=2026-11-30&format=csv");
});

test("never shows the numbers of the period before", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-12-23T03:00:00.000Z"));
  let answerOld = () => undefined as void;
  const old = new Promise<void>((done) => (answerOld = done));
  await open(page, admin, "/admin/reports", {
    "GET /admin/reports/overview": () => report(1_200_000),
  });
  const revenue = page.locator(".ant-statistic", { hasText: "Tổng doanh thu" });
  await expect(revenue).toContainText("1.200.000");
  await page.route("**/admin/reports/overview?**", async (route) => {
    const lastMonth = route.request().url().includes("fromDate=2026-11-01");
    if (lastMonth) await old;
    await route.fulfill({ json: report(lastMonth ? 1_100_000 : 9_900_000) });
  });

  const pick = async (label: string) => {
    await page.getByPlaceholder("Từ ngày").click();
    await page.getByText(label, { exact: true }).click();
  };
  await pick("Tháng trước");
  await expect(revenue).toHaveCount(0); // loading, not the old numbers
  await pick("Năm nay");
  await expect(revenue).toContainText("9.900.000");
  answerOld();
  await page.waitForTimeout(300);
  await expect(revenue).toContainText("9.900.000");
});

test("shows zeros for a period without bookings", async ({ page }) => {
  await open(page, admin, "/admin/reports?fromDate=2026-01-01&toDate=2026-01-31", {
    "GET /admin/reports/overview": () => ({
      ...report(0),
      statusCounts: Object.fromEntries(Object.keys(statusCounts).map((key) => [key, 0])),
      series: series.map((point) => ({ ...point, revenue: 0, bookings: 0, occupancyRate: 0 })),
    }),
  });
  await expect(page.locator(".ant-statistic", { hasText: "Tổng doanh thu" })).toContainText(/0\s₫/);
  await expect(page.getByText("Chưa có dữ liệu trạng thái.")).toBeVisible();
  await expect(page.getByText("Không thể tải báo cáo.")).toHaveCount(0);
});

const dashboard = (totalRevenue: number, totalBookings: number) => ({
  totalUsers: 25,
  totalOwners: 5,
  newUsers: totalBookings ? 14 : 0,
  newOwners: totalBookings ? 3 : 0,
  totalLocations: 12,
  totalBookings,
  totalRevenue,
  statusCounts: totalBookings
    ? statusCounts
    : Object.fromEntries(Object.keys(statusCounts).map((key) => [key, 0])),
  series: totalBookings
    ? series
    : series.map((point) => ({ ...point, revenue: 0, bookings: 0, occupancyRate: 0 })),
  recentBookings: [
    { id: 1, bookingCode: "UC08CODE", status: 6, createdAt: "2026-12-01T03:00:00.000Z", locationName: "UC08 Villa", guestName: "E2E Guest" },
  ],
  pendingQueues: { ownerApplications: 1, refundRequests: 2, ownerPayouts: 3 },
});

test("the admin dashboard follows a period and marks the numbers that do not", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-12-23T03:00:00.000Z"));
  const asked: string[] = [];
  let answerLate = () => undefined as void;
  const late = new Promise<void>((done) => (answerLate = done));
  await open(page, admin, "/admin/dashboard?fromDate=2026-02-30&toDate=2026-03-01", {
    "GET /admin/dashboard": async (_request, url) => {
      asked.push(url.search);
      const from = url.searchParams.get("fromDate");
      if (from === "2026-01-01") return dashboard(0, 0);
      if (from !== "2026-11-01") return dashboard(1_200_000, 4);
      await late;
      return {
        ...dashboard(1_100_000, 7),
        statusCounts: { ...statusCounts, completed: 3 },
        series: [{ ...series[0], date: "2026-11-05" }, { ...series[1], date: "2026-11-06" }],
      };
    },
  });
  const card = (label: string) =>
    page.locator(".kpi-metric-card", { has: page.getByText(label, { exact: true }) });
  const revenue = card("Tổng doanh thu");
  const pick = async (label: string) => {
    await page.getByPlaceholder("Từ ngày").click();
    await page.getByText(label, { exact: true }).click();
  };

  // A wrong link opens this month.
  await expect(revenue).toContainText(/1\.200\.000.*4 đơn đặt trong kỳ/);
  await expect(page.getByPlaceholder("Từ ngày")).toHaveValue("01/12/2026");
  expect(asked).toEqual(["?fromDate=2026-12-01&toDate=2026-12-23"]);

  const chart = page.getByRole("application").first();
  await expect(chart).toContainText("01-12");
  const breakdown = page.locator(".ant-card", { hasText: "Phân bổ trạng thái" });
  await expect(breakdown).toContainText("5Tổng");

  await pick("Tháng trước");
  await expect(revenue).toHaveCount(0); // loading, not the old numbers
  answerLate();
  await expect(revenue).toContainText(/1\.100\.000.*7 đơn đặt trong kỳ/);
  expect(asked).toHaveLength(2);
  await expect(chart).toContainText("05-11");
  await expect(breakdown).toContainText("7Tổng");

  // Two numbers of the period: one person can be in both, so no sum.
  await expect(card("Khách mới")).toContainText(/14\s*Trong kỳ/);
  await expect(card("Chủ cơ sở mới")).toContainText(/3\s*Trong kỳ/);

  // These are the numbers of now, whatever the period.
  await expect(card("Người dùng")).toContainText("5 chủ cơ sở · đến nay");
  await expect(card("Địa điểm")).toContainText("Đến nay");
  await expect(card("Hàng đợi chờ duyệt")).toContainText(/6.*1 hồ sơ · 2 hoàn tiền · 3 chi trả/);
  await expect(page.getByText("Đơn đặt gần đây (mọi kỳ)")).toBeVisible();

  await page.reload();
  await expect(revenue).toContainText("1.100.000");
  await expect(page.getByPlaceholder("Đến ngày")).toHaveValue("30/11/2026");

  await pick("Năm nay");
  await expect(revenue).toContainText(/0\s₫.*0 đơn đặt trong kỳ/);
  await expect(card("Khách mới")).toContainText(/0\s*Trong kỳ/);
  await expect(page.getByText("Chưa có dữ liệu trạng thái.")).toBeVisible();
  await expect(page.getByText("Doanh thu và đặt phòng", { exact: true })).toBeVisible();
});

const types = [
  { id: 1, name: "Villa", code: "VILLA", isActive: true },
  { id: 2, name: "Homestay", code: "HOME", isActive: false },
];
const lists = {
  "GET /locations/location-types": () => types,
  "GET /admin/reports/provinces": () => ["Đà Nẵng", "Hà Nội"],
};
/** Each filter has its own amount, so the screen tells which one it shows. */
const amountOf = ({ searchParams }: URL) =>
  1_000_000 +
  (searchParams.get("locationTypeId") === "2" ? 200_000 : 0) +
  (searchParams.get("province") === "Đà Nẵng" ? 30_000 : 0);
const choose = async (page: Page, box: string, option: string) => {
  await page.getByRole("combobox", { name: box }).click();
  await page.locator(".ant-select-item-option", { hasText: option }).click();
};
const NOTE = "Số tài khoản và hàng đợi là của toàn hệ thống, không theo loại hình hay tỉnh.";

test("admins filter the report, the file and the dashboard by type and province", async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date("2026-12-23T03:00:00.000Z"));
  const asked: string[] = [];
  let exported = "";
  await open(page, admin, "/admin/reports", {
    ...lists,
    "GET /admin/reports/overview": (_request, url) => {
      asked.push(url.search);
      return report(amountOf(url));
    },
    "GET /admin/reports/export": (_request, url) => {
      exported = url.search;
      return {};
    },
    "GET /admin/dashboard": (_request, url) => {
      asked.push(url.search);
      return dashboard(amountOf(url), 4);
    },
  });
  const revenue = page
    .locator(".reports-metric, .kpi-metric-card")
    .filter({ hasText: "Tổng doanh thu" });
  const month = "?fromDate=2026-12-01&toDate=2026-12-23";
  const danang = "&province=%C4%90%C3%A0+N%E1%BA%B5ng";

  await expect(revenue).toContainText("1.000.000");
  await expect(page.getByTitle("Tất cả loại hình")).toBeVisible();
  await expect(page.getByTitle("Tất cả tỉnh")).toBeVisible();
  // A type that is no longer offered still has past revenue.
  await choose(page, "Loại hình", "Homestay (ngừng dùng)");
  await expect(revenue).toContainText("1.200.000");
  await choose(page, "Tỉnh", "Đà Nẵng");
  await expect(revenue).toContainText("1.230.000");
  expect(asked).toEqual([
    month,
    `${month}&locationTypeId=2`,
    `${month}&locationTypeId=2${danang}`,
  ]);

  const download = page.waitForEvent("download");
  await press(page, "Xuất báo cáo CSV");
  await download;
  expect(exported).toBe(`${month}&locationTypeId=2${danang}&format=csv`);

  await page.reload();
  await expect(revenue).toContainText("1.230.000");
  await expect(page.getByTitle("Homestay (ngừng dùng)")).toBeVisible();
  await expect(page.getByTitle("Đà Nẵng")).toBeVisible();

  // The same link part on the dashboard gives the same numbers.
  await page.goto(`/admin/dashboard${new URL(page.url()).search}`);
  await expect(revenue).toContainText("1.230.000");
  expect(asked.at(-1)).toBe(`${month}&locationTypeId=2${danang}`);
  await expect(page.getByText(NOTE)).toBeVisible();
  await choose(page, "Loại hình", "Tất cả loại hình");
  await expect(revenue).toContainText("1.030.000");
  await expect(page.getByText(NOTE)).toBeVisible();
  await choose(page, "Tỉnh", "Tất cả tỉnh");
  await expect(revenue).toContainText("1.000.000");
  await expect(page.getByText(NOTE)).toHaveCount(0);
  await expect(page).toHaveURL(/\/admin\/dashboard\??$/);
});

test("a filter from a link: wrong parts are dropped, unknown ones are shown", async ({ page }) => {
  const asked: string[] = [];
  await open(page, admin, "/admin/reports?locationTypeId=abc&province=Atlantis", {
    ...lists,
    "GET /admin/reports/overview": (_request, url) => {
      asked.push(url.search);
      return report(0);
    },
  });
  await expect(page.locator(".ant-statistic", { hasText: "Tổng doanh thu" })).toContainText(/0\s₫/);
  await expect(page.getByText("Không thể tải báo cáo.")).toHaveCount(0);
  await expect(page.getByTitle("Tất cả loại hình")).toBeVisible();
  await expect(page.getByTitle("Atlantis")).toBeVisible();
  expect(asked[0]).toMatch(/&province=Atlantis$/);
  expect(asked[0]).not.toContain("locationTypeId");

  await page.goto("/admin/reports?locationTypeId=99");
  await expect(page.getByTitle("Loại hình #99")).toBeVisible();
});

test("the numbers stay when the lists of types and provinces cannot be read", async ({ page }) => {
  await open(page, admin, "/admin/reports", {
    "GET /locations/location-types": () => refuse(403, "x"),
    "GET /admin/reports/provinces": () => refuse(403, "x"),
    "GET /admin/reports/overview": () => report(1_200_000),
  });
  await expect(page.locator(".ant-statistic", { hasText: "Tổng doanh thu" })).toContainText(
    "1.200.000",
  );
  for (const box of ["Loại hình", "Tỉnh"]) {
    await page.getByRole("combobox", { name: box }).click();
    await expect(
      page.locator(".ant-select-item-option-disabled:visible", {
        hasText: "Không tải được danh sách",
      }),
    ).toBeVisible({ timeout: 15_000 });
    await page.keyboard.press("Escape");
    await expect(page.locator(".ant-select-dropdown:visible")).toHaveCount(0); // it fades out
  }
});

test("never shows the numbers of the filter before", async ({ page }) => {
  let answerSlow = () => undefined as void;
  const slow = new Promise<void>((done) => (answerSlow = done));
  await open(page, admin, "/admin/dashboard", {
    ...lists,
    "GET /admin/dashboard": async (_request, url) => {
      if (url.search.endsWith("locationTypeId=2")) await slow;
      return dashboard(amountOf(url), 4);
    },
  });
  const revenue = page.locator(".kpi-metric-card", { hasText: "Tổng doanh thu" });
  await expect(revenue).toContainText("1.000.000");
  await choose(page, "Loại hình", "Homestay");
  await expect(revenue).toHaveCount(0); // loading, not the old numbers
  await choose(page, "Tỉnh", "Đà Nẵng");
  await expect(revenue).toContainText("1.230.000");
  answerSlow();
  await page.waitForTimeout(300);
  await expect(revenue).toContainText("1.230.000");
});

test("a list that was read stays when reading it again fails", async ({ page }) => {
  let failed = 0;
  let down = false;
  await open(page, admin, "/admin/reports", {
    ...lists,
    "GET /locations/location-types": () => {
      if (!down) return types;
      failed += 1;
      return refuse(403, "x");
    },
    "GET /admin/reports/overview": () => report(1_200_000),
    "GET /admin/dashboard": () => dashboard(1_200_000, 4),
  });
  await expect(page.locator(".reports-metric").first()).toBeVisible();
  down = true;
  await page.getByRole("menuitem", { name: "Dashboard" }).click();
  await expect(page.locator(".kpi-metric-card").first()).toBeVisible();
  await expect.poll(() => failed, { timeout: 15_000 }).toBe(4); // and three retries
  await page.waitForTimeout(300);
  await choose(page, "Loại hình", "Homestay (ngừng dùng)");
  await expect(page).toHaveURL(/locationTypeId=2/);
});

test("owners do not send the filters of admins", async ({ page }) => {
  const asked: string[] = [];
  await open(
    page,
    owner,
    "/owner/reports?fromDate=2026-11-01&toDate=2026-11-30&locationId=7&locationTypeId=2&province=x",
    {
      "GET /owner/reports/revenue": (_request, url) => {
        asked.push(url.search);
        return report(1_200_000);
      },
    },
  );
  await expect.poll(() => asked).toEqual([
    "?fromDate=2026-11-01&toDate=2026-11-30&locationId=7",
  ]);
  await expect(page.getByRole("combobox", { name: "Tỉnh" })).toHaveCount(0);
});
