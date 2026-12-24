import { expect, test } from "@playwright/test";
import { admin, open, owner, pageOf, press, refuse } from "./helpers/mock-api";

const location = {
  id: 3,
  name: "Nhà Bị Khóa",
  price: 100000,
  nightlyPrice: 100000,
  priceUnit: "VND/đêm",
  area: 20,
  maxGuestCount: 4,
  quantity: 1,
  isActive: false,
  isLocked: true,
  createdAt: "2026-12-01T00:00:00.000Z",
  type: { id: 1, name: "Villa", code: "VILLA" },
  address: { id: 1, fullAddress: "1 Phố Huế", province: "Hà Nội", district: "Hai Bà Trưng", country: "Việt Nam", lat: 21, lng: 105 },
};
const request = {
  id: 5,
  message: "Tôi đã thay ảnh",
  status: "PENDING",
  rejectReason: null as string | null,
  createdAt: "2026-12-23T04:00:00.000Z",
  decidedAt: null,
};
const detail = {
  ...location,
  description: "Mô tả hiện tại",
  lockReason: "Ảnh không đúng thực tế",
  lockedAt: "2026-12-23T03:00:00.000Z",
  unlockRequest: null as typeof request | null,
  media: [{ id: 9, type: "image", url: "https://img.test/old.jpg", displayOrder: 1 }],
  services: [
    { serviceId: 1, name: "Wi-Fi", isFree: true, isActive: true },
    { serviceId: 2, name: "Bồn tắm", isFree: true, isActive: false },
  ],
};
const place = {
  "GET /locations/location-types": () => [{ id: 1, name: "Villa", code: "VILLA", isActive: true }],
  "GET /services": () => [
    { id: 1, name: "Wi-Fi", isActive: true },
    { id: 2, name: "Bồn tắm", isActive: true },
  ],
  "GET /owner/location": () => pageOf([location]),
};

test("an owner reads why a location is locked, asks, and asks again after a refusal", async ({ page }) => {
  let current: typeof request | null = { ...request, status: "REJECTED", rejectReason: "Vẫn còn ảnh cũ" };
  let sent: unknown;
  await page.setViewportSize({ width: 375, height: 800 });
  await open(page, owner, "/owner/locations?status=locked", {
    ...place,
    "GET /owner/location/3": () => ({ ...detail, unlockRequest: current }),
    "POST /owner/location/3/unlock-requests": (call) => {
      sent = call.postDataJSON();
      current = { ...request, message: "Đã xóa ảnh cũ" };
      return current;
    },
  });
  await press(page, "Yêu cầu mở khóa");
  const drawer = page.getByRole("dialog");
  await expect(drawer.getByText(/Ảnh không đúng thực tế/)).toBeVisible();
  await expect(drawer.getByText(/Vẫn còn ảnh cũ/)).toBeVisible();
  await expect(drawer.getByRole("button", { name: "Kích hoạt" })).toHaveCount(0);
  await drawer.getByLabel("Lời nhắn cho quản trị viên").fill("Đã xóa ảnh cũ");
  await press(page, "Gửi yêu cầu mở khóa");
  await expect(drawer.getByText(/Đang chờ quản trị viên xử lý/)).toBeVisible();
  await expect(drawer.getByLabel("Lời nhắn cho quản trị viên")).toHaveCount(0);
  expect(sent).toEqual({ message: "Đã xóa ảnh cũ" });
});

test("an owner adds a video and another cover while the location is locked", async ({ page }) => {
  const signed: unknown[] = [];
  let saved: Record<string, unknown> | undefined;
  await open(page, owner, "/owner/locations", {
    ...place,
    "GET /owner/location/3": () => detail,
    "POST /upload/signature": (call) => {
      signed.push(call.postDataJSON());
      return { uploadUrl: `https://upload.test/${call.postDataJSON().resourceType}` };
    },
    "POST /image": () => ({ secure_url: "https://img.test/new.png" }),
    "POST /video": () => ({ secure_url: "https://img.test/new.mp4" }),
    "PATCH /owner/location/3": (call) => {
      saved = call.postDataJSON();
      return {};
    },
  });
  await page.locator("button:has(.anticon-edit)").click();
  await expect(page.getByText("Lý do: Ảnh không đúng thực tế")).toBeVisible();
  await page.locator(".ant-steps-item").filter({ hasText: "Ảnh và dịch vụ" }).click();
  await expect(page.getByText("Bồn tắm (đang tắt)")).toBeVisible();

  const input = page.locator('input[type="file"]');
  const file = (name: string, mimeType: string) => ({ name, mimeType, buffer: Buffer.from("x") });
  await input.setInputFiles([
    file("moi.png", "image/png"),
    file("a.mp4", "video/mp4"),
    file("b.mp4", "video/mp4"),
  ]);
  await expect(page.getByText("Chỉ được tối đa 1 video.")).toBeVisible();
  await page.locator(".create-location-modal__file").filter({ hasText: "b.mp4" }).locator("button:has(.anticon-delete)").click();
  await expect(page.getByText("Chỉ được tối đa 1 video.")).toHaveCount(0);
  await press(page, "Đặt moi.png làm ảnh bìa");
  await press(page, "Lưu thay đổi");
  await expect(page.getByText("Đã cập nhật thông tin địa điểm.")).toBeVisible();

  expect(signed).toEqual(
    expect.arrayContaining([
      { resourceType: "image", purpose: "location" },
      { resourceType: "video", purpose: "general" },
    ]),
  );
  expect(saved?.media).toEqual([
    { type: "image", url: "https://img.test/new.png", displayOrder: 1 },
    { type: "image", url: "https://img.test/old.jpg", displayOrder: 2 },
    { type: "video", url: "https://img.test/new.mp4", displayOrder: 3 },
  ]);
  expect(saved).not.toHaveProperty("services");
});

test("keeps what was typed when an upload fails", async ({ page }) => {
  let patched = false;
  await open(page, owner, "/owner/locations", {
    ...place,
    "GET /owner/location/3": () => detail,
    "POST /upload/signature": () => refuse(429, "Bạn tải lên quá nhiều"),
    "PATCH /owner/location/3": () => {
      patched = true;
      return {};
    },
  });
  await page.locator("button:has(.anticon-edit)").click();
  await page.getByLabel("Số khách tối đa").fill("6");
  await page.locator(".ant-steps-item").filter({ hasText: "Ảnh và dịch vụ" }).click();
  await page.locator('input[type="file"]').setInputFiles({ name: "a.mp4", mimeType: "video/mp4", buffer: Buffer.from("x") });
  await press(page, "Lưu thay đổi");
  await expect(page.getByText("Bạn tải lên quá nhiều")).toBeVisible();
  await expect(page.locator(".create-location-modal__file")).toHaveCount(2);
  await page.locator(".ant-steps-item").filter({ hasText: "Thông tin" }).click();
  await expect(page.getByLabel("Số khách tối đa")).toHaveValue("6");
  expect(patched).toBe(false);
});

test("an admin comes from the bell, looks at the location, then decides", async ({ page }) => {
  const queue = (id: number, name: string) => ({
    ...request,
    id,
    location: { id: id === 5 ? 3 : 4, name, isLocked: true, lockReason: "Ảnh không đúng thực tế", lockedAt: null },
    owner: { id: 2, fullName: "Chủ B", email: "owner@example.test", phoneNumber: "0900000002" },
  });
  let rows = [queue(5, "Nhà Bị Khóa"), queue(6, "Nhà Thứ Hai")];
  const seen: string[] = [];
  const locationTab = page.getByRole("tab", { name: /Địa điểm/ });
  let unlocked: unknown;
  let rejected: unknown;
  await open(page, admin, "/admin/dashboard", {
    "GET /notifications/me": () => ({
      items: [{ id: 1, type: "LOCATION_UNLOCK_REQUESTED", title: "Yêu cầu mở khóa địa điểm", message: "Chủ cơ sở xin mở khóa", isRead: true, userId: 1, createdAt: request.createdAt, updatedAt: request.createdAt }],
      unreadCount: 0,
    }),
    "GET /admin/location-unlock-requests": (_, url) => {
      // The tabs count with calls of their own.
      if (url.searchParams.get("limit") !== "1") seen.push(url.search);
      return pageOf(rows, { pendingCount: rows.length });
    },
    "GET /admin/locations/3": () => ({ ...detail, media: [...detail.media, { id: 10, type: "video", url: "https://img.test/v.mp4", displayOrder: 2 }] }),
    "PATCH /admin/location-unlock-requests/6/reject": (call) => {
      rejected = call.postDataJSON();
      rows = rows.filter(({ id }) => id !== 6);
      return {};
    },
    "PATCH /admin/locations/3/status": (call) => {
      unlocked = call.postDataJSON();
      rows = [];
      return {};
    },
  });
  await page.getByRole("button", { name: "Thông báo" }).first().click();
  await page.getByText("Chủ cơ sở xin mở khóa").click();
  await expect(page).toHaveURL(/\/admin\/unlock-requests$/);
  await expect(locationTab.getByText("2 đang chờ")).toBeVisible();
  expect(seen[0]).toContain("status=PENDING");

  const second = page.getByRole("row", { name: /Nhà Thứ Hai/ });
  await second.getByRole("button", { name: "Từ chối" }).click();
  await page.getByLabel("Lý do từ chối").fill("Vẫn còn ảnh cũ");
  await press(page, "Từ chối yêu cầu");
  await expect(second).toHaveCount(0);
  expect(rejected).toEqual({ reason: "Vẫn còn ảnh cũ" });

  await press(page, "Xem địa điểm");
  const drawer = page.locator(".location-detail-drawer");
  await expect(drawer.getByText("Mô tả hiện tại")).toBeVisible();
  await expect(drawer.locator("video")).toHaveCount(1);
  await drawer.getByRole("button", { name: "Mở khóa" }).click();
  await page.locator(".ant-modal-confirm").getByRole("button", { name: "Mở khóa" }).click();
  await expect(locationTab.getByText("0 đang chờ")).toBeVisible();
  await expect(drawer.getByRole("button", { name: "Mở khóa" })).toHaveCount(0);
  expect(unlocked).toEqual({ isLocked: false });
});

test("an owner cannot open the queue of the admins", async ({ page }) => {
  let asked = false;
  await open(page, owner, "/admin/unlock-requests", {
    "GET /admin/location-unlock-requests": () => {
      asked = true;
      return pageOf([]);
    },
  });
  await expect(page).not.toHaveURL(/unlock-requests/);
  expect(asked).toBe(false);
});
