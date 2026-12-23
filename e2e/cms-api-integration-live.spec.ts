import { expect, test, type Page } from "@playwright/test";
import { apiUrl, LiveBackend, signInAs } from "./helpers/live-backend";

test.skip(
  process.env.LIVE_E2E !== "1",
  "Requires built be-datn (BE_WORKTREE) and local MySQL 3306",
);
test.use({ trace: "off", video: "off", screenshot: "off" });
test.describe.configure({ mode: "serial" });
test.setTimeout(90_000);

interface Account {
  id: number;
  email: string;
}
type Refund = { id: number; code: string };
interface Ready {
  type: "ready";
  admin: Account;
  owner: Account;
  customer: Account;
  password: string;
  locationId: number;
  refunds: Record<"pay" | "held" | "ask", Refund>;
}
const live = new LiveBackend<Ready>();
const sql = live.sql;
const savedRefund = async (id: number) =>
  (await sql("SELECT * FROM tb_refund_request WHERE id = ?", [id]))[0];
let fixture: Ready;

test.beforeAll(async () => {
  test.setTimeout(90_000); // the migrations alone may take half a minute
  fixture = await live.start();
});
test.afterAll(() => live.stop());

const signIn = (page: Page, account: Account, home: string) =>
  signInAs(page, account.email, fixture.password, home);

const search = async (page: Page, placeholder: RegExp, text: string) => {
  await page.getByPlaceholder(placeholder).fill(text);
  await page.keyboard.press("Enter");
};
const pick = async (page: Page, select: string, option: string) => {
  await page.locator(".ant-select").filter({ hasText: select }).click();
  await page.locator(".ant-select-item-option").filter({ hasText: option }).click();
};

test("an admin pays, returns, questions and rejects refunds", async ({ page }) => {
  const { pay, held, ask } = fixture.refunds;
  await signIn(page, fixture.admin, "/admin");
  await page.goto("/admin/refunds");
  await expect(page.getByText("trên tổng số 15 bản ghi")).toBeVisible();

  const openRefund = async (code: string) => {
    await search(page, /Tìm mã đơn/, code);
    await expect(page.locator("tbody tr.ant-table-row")).toHaveCount(1);
    await page.getByRole("row", { name: new RegExp(code) }).getByRole("button", { name: "Xem" }).click();
  };

  // Pay: the oldest refund is on the second page, and its account changes
  // after the list was loaded.
  await expect(page.getByText(pay.code)).toHaveCount(0);
  await pick(page, "Trạng thái", "Chờ xử lý");
  await openRefund(pay.code);
  await sql("UPDATE tb_refund_request SET accountNumber = '9988776655' WHERE id = ?", [pay.id]);
  await page.getByRole("button", { name: "Nhận chuyển tay" }).click();
  await expect(page.getByRole("dialog").getByText("9988776655")).toBeVisible();
  await page.getByLabel("Mã giao dịch ngân hàng").fill("FT-LIVE-1");
  await page.getByRole("button", { name: "Ghi nhận đã chuyển" }).click();
  await page.getByRole("button", { name: "Đã chuyển đủ" }).click();
  await expect(page.getByText("Đã ghi nhận hoàn tiền.")).toBeVisible();
  expect(await savedRefund(pay.id)).toMatchObject({
    status: "COMPLETED",
    transferReference: "FT-LIVE-1",
    processedBy: fixture.admin.id,
  });

  // Held by another active admin: the API refuses, and says why.
  await page.goto("/admin/refunds?status=MANUAL");
  await openRefund(held.code);
  await expect(page.getByText(/Quản trị viên khác đang giữ/)).toBeVisible();
  await page.getByRole("button", { name: "Trả lại" }).click();
  await page.getByLabel(/Đã đối chiếu sao kê/).check();
  await page.getByRole("button", { name: "Xác nhận trả lại" }).click();
  await expect(page.getByText("Yêu cầu này đang được quản trị viên khác chuyển tay")).toBeVisible();
  expect(await savedRefund(held.id)).toMatchObject({ status: "MANUAL" });

  // Ask the guest for another account, withdraw, claim, return, reject.
  await page.goto("/admin/refunds");
  await openRefund(ask.code);
  await page.getByRole("button", { name: "Yêu cầu cập nhật tài khoản" }).click();
  await page.getByLabel("Lý do cần cập nhật tài khoản").fill("Sai tên");
  await page.getByRole("button", { name: "Gửi yêu cầu" }).click();
  await expect(page.getByRole("cell", { name: "Chờ khách cập nhật tài khoản" })).toBeVisible();
  await page.getByRole("button", { name: "Xem" }).click();
  await expect(page.getByRole("dialog").getByText("Sai tên")).toBeVisible();
  await page.getByRole("button", { name: "Rút yêu cầu cập nhật" }).click();
  await expect(page.getByRole("cell", { name: "Chuyển lỗi" })).toBeVisible();

  await page.getByRole("button", { name: "Xem" }).click();
  await page.getByRole("button", { name: "Nhận chuyển tay" }).click();

  // A reference already recorded is refused, and what was typed is kept.
  await page.getByLabel("Mã giao dịch ngân hàng").fill("FT-LIVE-1");
  await page.getByRole("button", { name: "Ghi nhận đã chuyển" }).click();
  await page.getByRole("button", { name: "Đã chuyển đủ" }).click();
  await expect(page.locator(".ant-message-error")).toBeVisible();
  await expect(page.getByLabel("Mã giao dịch ngân hàng")).toHaveValue("FT-LIVE-1");
  expect(await savedRefund(ask.id)).toMatchObject({ status: "MANUAL" });

  await page.getByRole("button", { name: "Trả lại" }).click();
  await page.getByLabel("Tôi chắc chắn chưa chuyển tiền").check();
  await page.getByRole("button", { name: "Xác nhận trả lại" }).click();
  await expect(page.getByText("Đã trả lại yêu cầu hoàn tiền.")).toBeVisible();

  await page.getByRole("button", { name: "Xem" }).click();
  await page.getByRole("button", { name: "Từ chối" }).click();
  await page.getByLabel("Lý do từ chối").fill("Trùng yêu cầu");
  await page.getByRole("button", { name: "Xác nhận từ chối" }).click();
  await expect(page.getByRole("cell", { name: "Từ chối" })).toBeVisible();
  expect(await savedRefund(ask.id)).toMatchObject({
    status: "REJECTED",
    adminNote: "Trùng yêu cầu",
  });
});

test("a question goes from the guest to the owner to the admin", async ({ page, request }) => {
  const login = await request.post(`${apiUrl}/auth/sign-in`, {
    data: { email: fixture.customer.email, password: fixture.password },
  });
  const { accessToken } = (await login.json()) as { accessToken: string };
  const asked = await request.post(`${apiUrl}/location-questions`, {
    headers: { Authorization: `Bearer ${accessToken}` },
    data: { locationId: fixture.locationId, content: "Có chỗ đậu xe không?" },
  });
  expect(asked.status()).toBe(201);

  await signIn(page, fixture.owner, "/owner");
  await page.getByRole("button", { name: "Thông báo" }).first().click();
  await page.locator(".cms-notification-list__item").filter({ hasText: "Câu hỏi mới" }).click();
  await expect(page).toHaveURL(/\/owner\/questions$/);
  await expect(page.getByText("1 câu chờ trả lời")).toBeVisible();

  const box = page.getByLabel("Câu trả lời");
  const send = page.getByRole("button", { name: /(^| )Trả lời$/ });
  await box.fill("Gọi 0912 345 678 nhé");
  await send.click();
  await expect(page.locator(".ant-message-error")).toBeVisible();
  await expect(box).toHaveValue("Gọi 0912 345 678 nhé");
  await box.fill("Có, miễn phí");
  await send.click();
  await expect(page.getByText("0 câu chờ trả lời")).toBeVisible();

  await page.goto("/owner/questions?answered=true");
  await page.getByRole("button", { name: "Sửa" }).click();
  await box.fill("Có, miễn phí cả đêm");
  await page.getByRole("button", { name: "Lưu" }).click();
  await expect(page.getByText("Có, miễn phí cả đêm")).toBeVisible();

  await page.evaluate(() => localStorage.clear());
  await signIn(page, fixture.admin, "/admin");
  await page.goto("/admin/questions?limit=100");
  await search(page, /Tìm nội dung/, "miễn phí cả đêm");
  await page.getByRole("button", { name: "Ẩn", exact: true }).click();
  await page.getByRole("button", { name: "Ẩn câu hỏi" }).click();
  await expect(page.getByRole("cell", { name: "Đã ẩn" })).toBeVisible();
  await pick(page, "Hiển thị", "Đang hiện");
  await expect(page.getByText("Không có dữ liệu phù hợp.")).toBeVisible();

  await page.evaluate(() => localStorage.clear());
  await signIn(page, fixture.owner, "/owner");
  await page.goto("/owner/questions?answered=all");
  await expect(page.getByText("Đã ẩn")).toBeVisible();
  await expect(page.getByRole("button", { name: "Sửa" })).toHaveCount(0);
});

test("an owner creates a location, then edits its images and services", async ({ page }) => {
  let uploads = 0;
  // Images go to Cloudinary and addresses to a map service: neither is real here.
  await page.route("**/upload/signature", (route) =>
    route.fulfill({
      json: {
        uploadUrl: "https://upload.example.com/image",
        allowedMimeTypes: ["image/png"],
        maxFileSize: 1_000_000,
      },
    }),
  );
  await page.route("https://upload.example.com/**", (route) =>
    route.fulfill({ json: { secure_url: `https://img.example.com/${++uploads}.png` } }),
  );
  await page.route(/^https:.*(goong|locationiq|openstreetmap)/, (route) => route.abort());
  const image = { name: "a.png", mimeType: "image/png", buffer: Buffer.from("png") };
  const saved = async () =>
    (await sql("SELECT * FROM tb_location WHERE name = ?", ["E2E Nhà Mới"]))[0];
  const urls = async (id: unknown) =>
    (
      await sql("SELECT url FROM tb_location_media WHERE locationId = ? ORDER BY displayOrder", [id])
    ).map(({ url }) => url);
  const services = (id: unknown) =>
    sql("SELECT serviceId FROM tb_location_service WHERE locationId = ?", [id]);

  await signIn(page, fixture.owner, "/owner");
  await page.goto("/owner/locations");
  await page.getByRole("button", { name: /Thêm địa điểm|Tạo địa điểm/ }).click();
  await page.getByLabel("Tên địa điểm").fill("E2E Nhà Mới");
  await page.getByLabel("Loại địa điểm").click();
  await page.locator(".ant-select-item-option").filter({ hasText: "Villa" }).click();
  await page.getByLabel("Đơn giá theo đêm (VND)").fill("900000");
  await page.getByLabel("Diện tích (m²)").fill("50");
  await page.getByRole("button", { name: "Tiếp tục" }).click();
  await expect(page.getByText("Vui lòng nhập số khách tối đa")).toBeVisible();
  await page.getByLabel("Số khách tối đa").fill("5");
  await page.getByRole("button", { name: "Tiếp tục" }).click();
  await page.locator(".leaflet-container").click();
  await page.getByLabel("Địa chỉ đầy đủ").fill("1 Phố E2E");
  await page.getByLabel("Tỉnh/Thành").fill("Hà Nội");
  await page.getByLabel("Phường/Xã").fill("Tây Hồ");
  await page.getByLabel("Quốc gia").fill("Việt Nam");
  await page.getByRole("button", { name: "Tiếp tục" }).click();
  await page.locator('input[type="file"]').setInputFiles(image);
  await page.getByLabel("Chọn dịch vụ").click();
  await page.locator(".ant-select-item-option").filter({ hasText: "Wi-Fi" }).click();
  await page.keyboard.press("Escape");
  await page.getByRole("dialog").getByRole("button", { name: "Tạo địa điểm" }).click();
  await expect(page.getByText("Đã tạo địa điểm.")).toBeVisible();
  const { id, maxGuestCount } = (await saved())!;
  expect(maxGuestCount).toBe(5);
  expect(await urls(id)).toEqual(["https://img.example.com/1.png"]);
  expect(await services(id)).toHaveLength(1);

  const edit = async () => {
    await page.getByRole("row", { name: /E2E Nhà Mới/ }).locator("button:has(.anticon-edit)").click();
    await page.locator(".ant-steps-item").filter({ hasText: "Ảnh và dịch vụ" }).click();
    await expect(page.locator(".create-location-modal__service-name")).toHaveText("Wi-Fi");
  };
  const save = async () => {
    const answer = page.waitForResponse(
      (r) => r.url().endsWith(`/owner/location/${id}`) && r.request().method() === "PATCH",
    );
    await page.getByRole("button", { name: "Lưu thay đổi" }).click();
    expect((await answer).status()).toBe(200);
    await expect(page.getByRole("dialog")).toBeHidden();
  };

  // Saved untouched, nothing is lost.
  await page.reload();
  await edit();
  await save();
  expect(await urls(id)).toEqual(["https://img.example.com/1.png"]);
  expect(await services(id)).toHaveLength(1);

  await edit();
  await page.locator('input[type="file"]').setInputFiles({ ...image, name: "b.png" });
  await page.locator(".ant-select-clear").last().click({ force: true });
  await save();
  expect(await urls(id)).toEqual([
    "https://img.example.com/1.png",
    "https://img.example.com/2.png",
  ]);
  expect(await services(id)).toHaveLength(0);
});

test("location, booking and user screens match the API", async ({ page }) => {
  await signIn(page, fixture.owner, "/owner");
  await page.goto("/owner/locations");
  await expect(page.getByRole("row", { name: /Nhà Đang Mở/ })).toBeVisible();
  for (const [label, shown, gone] of [
    ["Bị khóa", "Nhà Bị Khóa", "Nhà Đang Mở"],
    ["Đang hoạt động", "Nhà Đang Mở", "Nhà Bị Khóa"],
  ]) {
    await page.locator(".app-data-toolbar__filter").nth(1).click();
    await page
      .locator(".ant-select-dropdown:not(.ant-select-dropdown-hidden) .ant-select-item-option")
      .filter({ hasText: label })
      .click();
    await expect(page.getByRole("row", { name: new RegExp(shown) })).toBeVisible();
    await expect(page.getByRole("row", { name: new RegExp(gone) })).toHaveCount(0);
  }

  // The location keeps its retired type; another retired type is not offered.
  await page.getByRole("row", { name: /Nhà Đang Mở/ }).locator("button:has(.anticon-edit)").click();
  await page.getByLabel("Loại địa điểm").click();
  await expect(page.locator(".create-location-modal, .ant-select-dropdown").getByText("Homestay (đã ngừng)").first()).toBeVisible();
  await expect(page.locator(".ant-select-item-option").filter({ hasText: "Villa" })).toBeVisible();
  await expect(page.locator(".ant-select-item-option").filter({ hasText: "Lều trại" })).toHaveCount(0);
  await page.keyboard.press("Escape");
  await page.getByLabel("Tên địa điểm").fill("Nhà Đang Mở 2");
  await page.getByRole("button", { name: "Lưu thay đổi" }).click();
  await expect(page.getByText("Đã cập nhật thông tin địa điểm.")).toBeVisible();

  await page.goto("/owner/bookings?limit=50");
  await expect(page.getByRole("row", { name: /E2E-0001/ })).toContainText("0912345678");
  await expect(page.getByRole("row", { name: /E2E-0002/ })).toContainText("Liên hệ mở lúc");
  await page.goto("/owner/customers");
  await expect(page.getByRole("row", { name: /E2E stranger/ })).toContainText("Chưa mở");

  await page.evaluate(() => localStorage.clear());
  await signIn(page, fixture.admin, "/admin");
  await page.goto("/admin/users");
  await expect(page.getByRole("row", { name: /E2E owner/ })).toContainText("Chủ cơ sở");
  await expect(page.getByRole("row", { name: /E2E customer/ })).toContainText("Khách hàng");
  const names = () => page.locator("tbody tr.ant-table-row .table-media-cell__title").allTextContents();
  const newestFirst = await names();
  await pick(page, "Ngày tham gia: Mới nhất", "Ngày tham gia: Cũ nhất");
  await expect.poll(names).toEqual([...newestFirst].reverse());
});
