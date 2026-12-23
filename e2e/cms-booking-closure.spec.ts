import { expect, test, type Page } from "@playwright/test";
import { admin, open, owner, pageOf, press, refuse } from "./helpers/mock-api";

test.use({ actionTimeout: 10_000 });

const booking = {
  id: 7,
  bookingCode: "SHB-07",
  bookingType: "HOURLY",
  createdAt: "2026-12-20T03:00:00.000Z",
  status: 2,
  noShowState: null as string | null,
  noShowAt: null as string | null,
  noShowReportedByOwner: false,
  arrivalNote: null as string | null,
  cancelReason: null as string | null,
  cancelledByAdmin: false,
  startDate: "2026-12-25",
  endDate: "2026-12-25",
  startTime: "2026-12-25T03:00:00.000Z",
  endTime: "2026-12-25T06:00:00.000Z",
  totalAmount: 1_000_000,
  depositAmount: 300_000,
  location: { id: 3, name: "Nhà A" },
  guest: { id: 5, fullName: "Lê Khách", email: null, phone: null },
  owner: { id: 2, fullName: "Chủ B", reportedNoShowCount: 3, finishedCount: 40 },
};
const disputed = {
  ...booking,
  status: 6,
  noShowState: "DISPUTED",
  noShowAt: "2026-12-25T07:00:00.000Z",
  noShowReportedByOwner: true,
  arrivalNote: "Lễ tân nói hết phòng",
};
const listOf = (row: object, disputedCount = 0) => ({
  data: [row],
  meta: { page: 1, limit: 10, total: 1, totalPages: 1, disputedCount },
});
const fillCancel = async (page: Page) => {
  await press(page, "Xem");
  await press(page, "Hủy đơn");
  await page.getByLabel("Lý do hủy").fill("Mất điện");
};

test("an admin cancels a booking, once", async ({ page }) => {
  let row = booking;
  const sent: unknown[] = [];
  await open(page, admin, "/admin/bookings", {
    "GET /admin/bookings": () => listOf(row),
    "POST /admin/bookings/7/cancel": (request) => {
      sent.push(request.postDataJSON());
      row = { ...booking, status: 3, cancelledByAdmin: true, cancelReason: "Mất điện" };
      return { bookingCode: "SHB-07", bookingStatus: 3, refundAmount: 300_000, refundRequestId: 1 };
    },
  });
  await fillCancel(page);
  await press(page, "Hủy đơn và hoàn cọc");
  await expect(page.getByText(/Khách được hoàn 300\.000/)).toBeVisible();
  await expect(page.locator("tr.ant-table-row")).toContainText("Đã hủy");
  expect(sent).toEqual([{ reason: "Mất điện" }]);
});

test("going offline never sends the cancellation later", async ({ page, context }) => {
  let sent = 0;
  await open(page, admin, "/admin/bookings", {
    "GET /admin/bookings": () => listOf(booking),
    "POST /admin/bookings/7/cancel": () => {
      sent += 1;
      return refuse(504, "");
    },
  });
  await fillCancel(page);
  await page.evaluate(() => window.dispatchEvent(new Event("offline")));
  await page.route("**/admin/bookings?**", (route) =>
    route.request().resourceType() === "document" ? route.continue() : route.abort(),
  );
  await press(page, "Hủy đơn và hoàn cọc");
  await expect(page.getByText(/chưa gửi gì/)).toBeVisible();
  await page.unroute("**/admin/bookings?**");
  await page.evaluate(() => window.dispatchEvent(new Event("online")));
  await context.setOffline(false);
  await page.waitForTimeout(500);
  expect(sent).toBe(0);
  await expect(page.getByLabel("Lý do hủy")).toHaveValue("Mất điện");

  // A lost answer is not a failure either.
  await press(page, "Hủy đơn và hoàn cọc");
  await expect(page.getByText(/^Chưa rõ kết quả/)).toBeVisible();
  expect(sent).toBe(1);
});

test("a dispute is reached from its notification and decided", async ({ page }) => {
  const searches: string[] = [];
  let decision: unknown;
  await open(page, admin, "/admin/dashboard", {
    "GET /admin/bookings": (_, url) => {
      searches.push(url.search);
      return listOf(disputed, 1);
    },
    "GET /notifications/me": () => ({
      items: [
        {
          id: 1, type: "NO_SHOW_DISPUTED", title: "Khách báo đã đến ở", message: "Đơn SHB-07",
          userId: 1, isRead: true, createdAt: booking.createdAt, updatedAt: booking.createdAt,
        },
      ],
      unreadCount: 0,
    }),
    "POST /admin/bookings/7/no-show-decision": (request) => {
      decision = request.postDataJSON();
      return { id: 7, status: 6, noShowState: "CLOSED" };
    },
  });
  await page.getByRole("button", { name: "Thông báo" }).first().click();
  await page.getByText("Đơn SHB-07").click();
  await expect(page).toHaveURL(/\/admin\/bookings\?noShowState=DISPUTED$/);
  await expect.poll(() => searches.at(-1)).toContain("noShowState=DISPUTED");
  await press(page, "Xem");
  await expect(page.getByText("3 / 40 đơn đã kết thúc")).toBeVisible();
  await press(page, "Kết luận tranh chấp");
  await expect(page.getByText(/một nửa cọc \(150\.000/)).toBeVisible();
  await page.getByRole("radio", { name: /Khách không đến/ }).check();
  await page.getByLabel("Ghi chú").fill("Đã xem camera");
  await press(page, "Gửi kết luận");
  await expect(page.getByText("Đã gửi kết luận.")).toBeVisible();
  expect(decision).toEqual({ guestStayed: false, note: "Đã xem camera" });
});

test("cancelling the bookings of a place goes on until none is left", async ({ page }) => {
  let count = 3;
  const sent: unknown[] = [];
  await open(page, admin, "/admin/locations", {
    "GET /admin/locations": () =>
      pageOf([{ id: 1, name: "Nhà A", isActive: true, isLocked: sent.length > 0, price: 1, createdAt: booking.createdAt }]),
    "GET /locations/location-types": () => [],
    "GET /admin/locations/1/upcoming-bookings": () => ({
      count, paidCount: count, depositTotal: count * 100_000,
    }),
    "PATCH /admin/locations/1/status": (request) => {
      sent.push(request.postDataJSON());
      const cancelled = count === 3 ? 2 : 1;
      count -= cancelled;
      return {
        id: 1, isLocked: true, isActive: false,
        bookings: { cancelled, failed: count ? [9] : [], remaining: count },
      };
    },
  });
  await page.getByRole("row", { name: /Nhà A/ }).getByRole("button").first().click();
  await page.locator(".ant-drawer").getByRole("button", { name: /Khóa địa điểm/ }).click();
  await expect(page.getByText(/3 đơn sắp tới · 3 đơn đã trả cọc · Tổng cọc 300\.000/)).toBeVisible();
  await page.getByLabel(/Hủy hết/).check();
  await page.getByLabel("Lý do").fill("Vi phạm");
  await page.locator(".ant-modal").getByRole("button", { name: "Khóa địa điểm" }).click();
  await expect(page.getByText(/Đã hủy 2 đơn · 1 đơn lỗi · Còn 1 đơn/)).toBeVisible();
  await press(page, "Hủy tiếp 1 đơn");
  await expect(page.getByText(/Đã hủy 1 đơn · 0 đơn lỗi · Còn 0 đơn/)).toBeVisible();
  const body = { isLocked: true, lockReason: "Vi phạm", cancelBookings: true };
  expect(sent).toEqual([body, body]);
  // The drawer behind it follows what the API says.
  await page.locator(".ant-modal").getByRole("button", { name: "Đóng" }).first().click();
  await expect(page.locator(".ant-drawer").getByRole("button", { name: "Mở khóa" })).toBeVisible();
});

test("an owner reports a guest who did not come", async ({ page }) => {
  const mine = {
    id: 7, bookingCode: "SHB-07", bookingType: "HOURLY", locationId: 3, locationName: "Nhà A",
    guest: { id: 5, fullName: "Lê Khách", email: null, phoneNumber: null },
    startDate: "2026-12-23", endDate: "2026-12-23", startTime: null, endTime: null, roomNumber: 1,
    status: 2, totalAmount: 1_000_000, createdAt: booking.createdAt, contactOpensAt: null,
    noShowState: null as string | null, canReportNoShow: true, cancelledByAdmin: false, cancelReason: null,
  };
  let row = mine;
  let reports = 0;
  await open(page, owner, "/owner/bookings", {
    "GET /owner/bookings": () => pageOf([row]),
    "POST /owner/bookings/SHB-07/no-show": () => {
      reports += 1;
      row = { ...mine, status: 6, noShowState: "WAITING_GUEST", canReportNoShow: false };
      return { bookingCode: "SHB-07", status: 6, noShowState: "WAITING_GUEST", guestDeadline: "2026-12-24T08:00:00.000Z" };
    },
  });
  const line = page.getByRole("row", { name: /SHB-07/ });
  await expect(line.getByRole("button", { name: /Check-in/ })).toHaveCount(0);
  await line.getByRole("button", { name: /Báo khách không đến/ }).click();
  await expect(page.getByText(/Khách có 24 giờ/)).toBeVisible();
  await page.getByRole("dialog").getByRole("button", { name: "Báo khách không đến" }).click();
  await expect(line).toContainText("Chờ khách phản hồi");
  await expect(line.getByRole("button", { name: /Báo khách/ })).toHaveCount(0);
  expect(reports).toBe(1);
});
