import { expect, test, type Page, type Route } from "@playwright/test";

// Each test loads every route twice.
test.setTimeout(90_000);

const isApiRequest = (route: Route) => {
  const type = route.request().resourceType();
  return type === "xhr" || type === "fetch" || type === "eventsource";
};

const adminUser = {
  id: 1,
  email: "admin@stayhub.vn",
  userRole: 0,
  status: 1,
  profile: { fullName: "Quản trị viên", phoneNumber: "0900000001" },
};

const ownerUser = {
  id: 2,
  email: "owner@stayhub.vn",
  userRole: 1,
  status: 1,
  ownerRequestStatus: 2,
  profile: { fullName: "Nguyễn Chủ Cơ Sở", phoneNumber: "0912345678" },
};

const emptyPage = {
  data: [],
  meta: { total: 0, page: 1, limit: 10, totalPages: 0 },
};

async function mockApisForUser(page: Page, user: typeof adminUser | typeof ownerUser) {
  await page.addInitScript(() => {
    localStorage.setItem("accessToken", "audit-access-token");
    localStorage.setItem("refreshToken", "audit-refresh-token");
  });

  await page.route("**/*", async (route) => {
    if (!isApiRequest(route)) {
      await route.continue();
      return;
    }

    const url = route.request().url();
    if (url.includes("/notifications/stream")) {
      await route.fulfill({
        status: 200,
        contentType: "text/event-stream",
        body: ": keepalive\n\n",
      });
      return;
    }
    if (url.includes("/users/me")) {
      await route.fulfill({ json: user });
      return;
    }
    if (url.includes("/notifications/me")) {
      await route.fulfill({ json: [] });
      return;
    }
    if (url.includes("/location-reviews")) {
      await route.fulfill({
        json: { items: [], total: 0, averageRating: 0, page: 1, limit: 10 },
      });
      return;
    }
    if (url.includes("/locations/location-types") || url.includes("/services")) {
      await route.fulfill({ json: [] });
      return;
    }
    await route.fulfill({ json: emptyPage });
  });
}

const publicRoutes = [
  "/login",
  "/forgot-password",
  "/unauthorized",
];

const adminRoutes = [
  "/admin/dashboard",
  "/admin/owners",
  "/admin/locations",
  "/admin/unlock-requests",
  "/admin/users",
  "/admin/bookings",
  "/admin/reviews",
  "/admin/questions",
  "/admin/categories",
  "/admin/refunds",
  "/admin/payouts",
  "/admin/reports",
];

const ownerRoutes = [
  "/owner/dashboard",
  "/owner/locations",
  "/owner/calendar",
  "/owner/customers",
  "/owner/bookings",
  "/owner/reviews",
  "/owner/questions",
  "/owner/payouts",
  "/owner/reports",
];

test.describe("CMS Routes UI Audit (Light & Dark, Desktop & Mobile)", () => {
  test("public auth routes render cleanly without errors or horizontal overflow", async ({
    browser,
  }) => {
    for (const colorScheme of ["light", "dark"] as const) {
      const context = await browser.newContext({
        colorScheme,
        viewport: { width: 1440, height: 900 },
      });
      const page = await context.newPage();
      const pageErrors: string[] = [];
      page.on("pageerror", (err) => pageErrors.push(err.message));

      for (const path of publicRoutes) {
        await page.goto(path);
        await expect(page.locator("html")).toHaveAttribute("data-theme", colorScheme);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(overflow, `${path} (${colorScheme} desktop)`).toBeLessThanOrEqual(2);
      }

      await page.setViewportSize({ width: 390, height: 844 });
      for (const path of publicRoutes) {
        await page.goto(path);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(overflow, `${path} (${colorScheme} mobile)`).toBeLessThanOrEqual(2);
      }

      expect(pageErrors, `pageerrors (${colorScheme})`).toEqual([]);
      await context.close();
    }
  });

  test("all admin routes render cleanly with Topbar and zero overflow", async ({
    browser,
  }) => {
    for (const colorScheme of ["light", "dark"] as const) {
      const context = await browser.newContext({
        colorScheme,
        viewport: { width: 1440, height: 900 },
      });
      const page = await context.newPage();
      const pageErrors: string[] = [];
      page.on("pageerror", (err) => pageErrors.push(err.message));

      await mockApisForUser(page, adminUser);

      for (const path of adminRoutes) {
        await page.goto(path);
        await expect(page.locator(".cms-header")).toBeVisible({ timeout: 15_000 });
        await expect(page.locator("html")).toHaveAttribute("data-theme", colorScheme);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(overflow, `${path} (${colorScheme} desktop)`).toBeLessThanOrEqual(2);
      }

      expect(pageErrors, `admin pageerrors (${colorScheme})`).toEqual([]);
      await context.close();
    }
  });

  test("all owner routes render cleanly with Topbar and zero overflow", async ({
    browser,
  }) => {
    for (const colorScheme of ["light", "dark"] as const) {
      const context = await browser.newContext({
        colorScheme,
        viewport: { width: 1440, height: 900 },
      });
      const page = await context.newPage();
      const pageErrors: string[] = [];
      page.on("pageerror", (err) => pageErrors.push(err.message));

      await mockApisForUser(page, ownerUser);

      for (const path of ownerRoutes) {
        await page.goto(path);
        await expect(page.locator(".cms-header")).toBeVisible({ timeout: 15_000 });
        await expect(page.locator("html")).toHaveAttribute("data-theme", colorScheme);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(overflow, `${path} (${colorScheme} desktop)`).toBeLessThanOrEqual(2);
      }

      expect(pageErrors, `owner pageerrors (${colorScheme})`).toEqual([]);
      await context.close();
    }
  });
});
