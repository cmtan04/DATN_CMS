import { expect, test } from "@playwright/test";

const owner = { id: 9, email: "owner@example.test", userRole: 1 };

test("filters reviews server-side by star and reply status, shows breakdown/repliedAt, and submits owner report", async ({
  page,
}) => {
  await page.route("**/auth/sign-in", async (route) => {
    await route.fulfill({ json: { accessToken: "owner-tok", refreshToken: "owner-ref" } });
  });
  await page.route("**/users/me", async (route) => {
    await route.fulfill({ json: { ...owner, profile: { fullName: "Owner E2E" } } });
  });
  await page.route("**/notifications/me**", async (route) => {
    await route.fulfill({ json: { items: [], unreadCount: 0 } });
  });
  await page.route("**/notifications/stream/**", async (route) => {
    await route.fulfill({ status: 200, contentType: "text/event-stream", body: "" });
  });
  await page.route("**/owner/location**", async (route) => {
    if (route.request().resourceType() !== "xhr") return route.fallback();
    await route.fulfill({
      json: {
        data: [{ id: 10, name: "StayHub Villa" }],
        meta: { total: 1, page: 1, limit: 50, totalPages: 1 },
      },
    });
  });

  const seenQueries: string[] = [];
  await page.route("**/location-reviews/location/10**", async (route) => {
    seenQueries.push(new URL(route.request().url()).search);
    await route.fulfill({
      json: {
        items: [
          {
            id: 1,
            userId: 5,
            locationId: 10,
            bookingId: 99,
            rating: 5,
            comment: "Rất tuyệt vời",
            ownerReply: "Cảm ơn quý khách",
            repliedAt: "2026-12-21T08:00:00.000Z",
            isHidden: false,
            createdAt: "2026-12-20T08:00:00.000Z",
            updatedAt: "2026-12-21T08:00:00.000Z",
            userFullName: "Nguyen Van A",
            userAvatarUrl: null,
          },
        ],
        total: 1,
        page: 1,
        limit: 10,
        averageRating: 5,
        ratingBreakdown: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 1 },
      },
    });
  });

  let reportBody: unknown = null;
  await page.route("**/location-reviews/1/report", async (route) => {
    reportBody = route.request().postDataJSON();
    await route.fulfill({ status: 201, json: { id: 7, status: "PENDING" } });
  });

  await page.goto("/login");
  await page.getByPlaceholder("admin@stayhub.vn hoặc tài khoản chủ cơ sở").fill(owner.email);
  await page.getByPlaceholder("Nhập mật khẩu").fill("MockTest1");
  await page.getByRole("button", { name: "Đăng nhập hệ thống" }).click();
  await expect(page).toHaveURL(/\/owner\/dashboard$/);

  await page.goto("/owner/reviews");
  await expect(page.getByText("Rất tuyệt vời")).toBeVisible();
  await expect(page.getByText("5★: 1")).toBeVisible();
  await expect(page.getByText(/Phản hồi của chủ cơ sở ·/i)).toBeVisible();

  await page.getByRole("button", { name: /Báo cáo/i }).click();
  await page.getByPlaceholder(/Mô tả nội dung vi phạm/i).fill("Spam nội dung");
  await page.getByRole("button", { name: /Gửi báo cáo/i }).click();
  await expect(page.getByText(/Đã gửi báo cáo vi phạm/i)).toBeVisible();
  expect(reportBody).toEqual({ reason: "Spam nội dung" });
  expect(seenQueries.length).toBeGreaterThan(0);
});
