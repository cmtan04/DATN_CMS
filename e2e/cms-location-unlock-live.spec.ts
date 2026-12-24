import { expect, test, type Page } from "@playwright/test";
import { LiveBackend, signInAs } from "./helpers/live-backend";
import { press } from "./helpers/mock-api";

test.skip(
  process.env.LIVE_E2E !== "1",
  "Requires built be-datn (BE_WORKTREE) and local MySQL 3306",
);
test.use({ trace: "off", video: "off", screenshot: "off", actionTimeout: 10_000 });
test.setTimeout(120_000);

type Account = { id: number; email: string };
interface Ready {
  type: "ready";
  admin: Account;
  owner: Account;
  password: string;
  placeId: number;
  services: number[];
}

const live = new LiveBackend<Ready>();
let fixture: Ready;
test.beforeAll(async () => {
  test.setTimeout(90_000); // the migrations alone may take half a minute
  fixture = await live.start("./cms-location-unlock-live-backend.cjs");
});
test.afterAll(() => live.stop());

const place = async () =>
  (await live.sql("SELECT * FROM tb_location WHERE id = ?", [fixture.placeId]))[0];
const requests = () =>
  live.sql("SELECT * FROM tb_location_unlock_request WHERE locationId = ? ORDER BY id", [fixture.placeId]);
const told = (type: string) => live.sql("SELECT userId FROM tb_notification WHERE type = ?", [type]);
const row = (page: Page) =>
  page.locator("tbody tr.ant-table-row").filter({ hasText: "Nhà Xin Mở" });

test("a locked location is fixed, asked for, refused, asked for again and unlocked", async ({ browser }) => {
  const signIn = async (who: "admin" | "owner") => {
    const page = await (await browser.newContext()).newPage();
    await signInAs(page, fixture[who].email, fixture.password, `/${who}`);
    return page;
  };
  const admin = await signIn("admin");
  const owner = await signIn("owner");
  const locationTab = admin.getByRole("tab", { name: /Địa điểm/ });

  await admin.goto("/admin/locations?limit=50");
  await row(admin).getByLabel("Khóa địa điểm").click();
  await admin.getByLabel("Lý do").fill("Ảnh không đúng thực tế");
  await admin.getByRole("dialog").getByRole("button", { name: "Khóa địa điểm" }).click();
  await expect(admin.getByText("Đã khóa địa điểm thành công.")).toBeVisible();

  // Fixed while locked: the API signs both files, only the last hop is faked.
  const uploads: string[] = [];
  await owner.route("https://api.cloudinary.com/**", async (route) => {
    const body = route.request().postDataBuffer()?.toString("latin1") ?? "";
    expect(body).toContain('name="signature"');
    const [, kind] = /local-e2e\/(\w+)\/upload$/.exec(route.request().url())!;
    uploads.push(kind);
    await route.fulfill({ json: { secure_url: `https://img.test/new.${kind}` } });
  });
  await owner.goto("/owner/locations?limit=50&status=locked");
  await row(owner).locator("button:has(.anticon-edit)").click();
  await expect(owner.getByText("Lý do: Ảnh không đúng thực tế")).toBeVisible();
  await owner.locator(".ant-steps-item").filter({ hasText: "Ảnh và dịch vụ" }).click();
  await expect(owner.getByText("Hồ bơi (đang tắt)")).toBeVisible();
  const file = (name: string, mimeType: string) => ({ name, mimeType, buffer: Buffer.from("x") });
  await owner.locator('input[type="file"]').setInputFiles([
    file("moi.png", "image/png"),
    file("phong.mp4", "video/mp4"),
  ]);
  await press(owner, "Đặt moi.png làm ảnh bìa");
  await press(owner, "Lưu thay đổi");
  await expect(owner.getByText("Đã cập nhật thông tin địa điểm.")).toBeVisible();
  expect(uploads.sort()).toEqual(["image", "video"]);
  expect(
    await live.sql("SELECT type, url, displayOrder FROM tb_location_media WHERE locationId = ? ORDER BY displayOrder", [fixture.placeId]),
  ).toEqual([
    { type: "image", url: "https://img.test/new.image", displayOrder: 1 },
    { type: "image", url: "https://img.test/old.jpg", displayOrder: 2 },
    { type: "video", url: "https://img.test/new.video", displayOrder: 3 },
  ]);
  expect(
    (await live.sql("SELECT isActive FROM tb_location_service WHERE locationId = ? ORDER BY serviceId", [fixture.placeId])).map(({ isActive }) => isActive),
  ).toEqual([1, 0]);
  expect(await place()).toMatchObject({ isLocked: 1, isActive: 0 });

  const ask = async (message: string) => {
    await owner.goto("/owner/locations?limit=50&status=locked");
    await row(owner).getByRole("button", { name: "Yêu cầu mở khóa" }).click();
    await owner.getByLabel("Lời nhắn cho quản trị viên").fill(message);
    await press(owner, "Gửi yêu cầu mở khóa");
    await expect(owner.getByText(/Đang chờ quản trị viên xử lý/)).toBeVisible();
  };
  await ask("Tôi đã thay ảnh bìa");
  expect((await told("LOCATION_UNLOCK_REQUESTED")).map(({ userId }) => userId)).toContain(fixture.admin.id);

  await admin.goto("/admin/unlock-requests");
  await expect(locationTab.getByText("1 đang chờ")).toBeVisible();
  await press(admin, "Xem địa điểm");
  await expect(admin.locator(".location-detail-drawer video")).toHaveCount(1);
  await admin.keyboard.press("Escape");
  await row(admin).getByRole("button", { name: "Từ chối" }).click();
  await admin.getByLabel("Lý do từ chối").fill("Vẫn còn ảnh cũ");
  await press(admin, "Từ chối yêu cầu");
  await expect(locationTab.getByText("0 đang chờ")).toBeVisible();
  expect(await told("LOCATION_UNLOCK_REJECTED")).toEqual([{ userId: fixture.owner.id }]);

  await owner.goto("/owner/locations?limit=50&status=locked");
  await row(owner).getByRole("button", { name: "Yêu cầu mở khóa" }).click();
  await expect(owner.getByText(/Vẫn còn ảnh cũ/)).toBeVisible();
  await ask("Đã xóa ảnh cũ");

  await admin.goto("/admin/unlock-requests");
  await row(admin).getByRole("button", { name: "Mở khóa" }).click();
  await admin.locator(".ant-modal-confirm").getByRole("button", { name: "Mở khóa" }).click();
  await expect(locationTab.getByText("0 đang chờ")).toBeVisible();
  expect(await requests()).toMatchObject([
    { status: "REJECTED", rejectReason: "Vẫn còn ảnh cũ", decidedBy: fixture.admin.id },
    { status: "APPROVED", message: "Đã xóa ảnh cũ", decidedBy: fixture.admin.id },
  ]);
  expect(await place()).toMatchObject({ isLocked: 0, isActive: 0 });

  // Unlocked, it stays hidden until its owner turns it on.
  await owner.goto("/owner/locations?limit=50");
  await row(owner).locator("button:has(.anticon-play-circle)").click();
  await owner.locator(".ant-modal-confirm").getByRole("button", { name: "Tiếp tục hoạt động" }).click();
  await expect(owner.getByText("Đã cập nhật trạng thái địa điểm.")).toBeVisible();
  expect(await place()).toMatchObject({ isLocked: 0, isActive: 1 });
});
