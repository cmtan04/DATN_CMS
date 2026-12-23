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
type Name =
  | "paid" | "paying" | "ending" | "absent" | "notCome" | "stayed"
  | "upcomingPaid" | "upcomingUnpaid" | "staying" | "kept";
interface Ready {
  type: "ready";
  admin: Account;
  owner: Account;
  password: string;
  bookings: Record<Name, { id: number; code: string }>;
}

const live = new LiveBackend<Ready>();
let fixture: Ready;
test.beforeAll(async () => {
  test.setTimeout(90_000); // the migrations alone may take half a minute
  fixture = await live.start("./cms-booking-closure-live-backend.cjs");
});
test.afterAll(() => live.stop());

const booking = async (name: Name) =>
  (await live.sql("SELECT * FROM tb_booking WHERE id = ?", [fixture.bookings[name].id]))[0];
const refunds = (name: Name) =>
  live.sql("SELECT * FROM tb_refund_request WHERE bookingId = ?", [fixture.bookings[name].id]);
const payouts = (name: Name) =>
  live.sql("SELECT * FROM tb_owner_payout WHERE bookingId = ?", [fixture.bookings[name].id]);
const row = (page: Page, text: string) =>
  page.locator("tbody tr.ant-table-row").filter({ hasText: text });
const signIn = (page: Page, who: "admin" | "owner") =>
  signInAs(page, fixture[who].email, fixture.password, `/${who}`);
/** Opens the dialog of a booking found by its code. */
const openCancel = async (page: Page, name: Name) => {
  const { code } = fixture.bookings[name];
  await page.goto(`/admin/bookings?search=${code}`);
  await row(page, code).getByRole("button", { name: "Xem" }).click();
  await press(page, "Hủy đơn");
  await page.getByLabel("Lý do hủy").fill("Cơ sở mất điện");
};

test("an admin cancels a paid booking, and pays the refund by hand", async ({ page }) => {
  await signIn(page, "admin");
  await openCancel(page, "paid");
  await expect(page.getByText(/hoàn 100% cọc: 150\.001/)).toBeVisible();
  await press(page, "Hủy đơn và hoàn cọc");
  await expect(page.getByText(/Đã hủy đơn\. Khách được hoàn 150\.001/)).toBeVisible();
  expect(await booking("paid")).toMatchObject({
    status: 3,
    cancelReason: "Cơ sở mất điện",
    cancelledBy: fixture.admin.id,
  });
  const [refund] = await refunds("paid");
  expect(refund).toMatchObject({ status: "NEEDS_BANK_INFO", refundAmount: 150001, accountNumber: "" });
  expect(await payouts("paid")).toHaveLength(0);

  await page.goto("/admin/refunds");
  const line = row(page, fixture.bookings.paid.code);
  await line.getByRole("button", { name: "Xem" }).click();
  await expect(page.getByRole("button", { name: "Từ chối" })).toHaveCount(0);
  await press(page, "Nhận chuyển tay");
  await page.getByLabel("Mã giao dịch ngân hàng").fill("FT-BC-1");
  await press(page, "Ghi nhận đã chuyển");
  await expect(page.getByText("Chỉ ghi đúng 4 số cuối.")).toBeVisible();
  await page.getByLabel("Ngân hàng đã chuyển tới").fill("ACB");
  await page.getByLabel("4 số cuối tài khoản").fill("6655");
  await page.getByLabel("Chủ tài khoản").fill("LE KHACH");
  await press(page, "Ghi nhận đã chuyển");
  await press(page, "Đã chuyển đủ");
  await expect(line).toContainText("Đã hoàn tiền");
  expect((await refunds("paid"))[0]).toMatchObject({
    status: "COMPLETED",
    transferReference: "FT-BC-1",
    adminNote: "ACB, ****6655, LE KHACH",
  });
});

test("a booking that changed under the dialog is not cancelled blindly", async ({ page }) => {
  await signIn(page, "admin");
  await openCancel(page, "paying");
  await expect(page.getByText(/Chưa ghi nhận tiền cọc/)).toBeVisible();
  const { id } = fixture.bookings.paying;
  await live.sql("UPDATE tb_payment SET status = 1, paidAt = UTC_TIMESTAMP() WHERE bookingId = ?", [id]);
  await live.sql("UPDATE tb_booking SET status = 2 WHERE id = ?", [id]);
  await page.getByRole("dialog").last().getByRole("button", { name: "Hủy đơn" }).click();
  await expect(page.getByText(/Đơn vừa thay đổi/)).toBeVisible();
  await expect(page.getByText(/hoàn 100% cọc: 150\.001/)).toBeVisible();
  expect(await booking("paying")).toMatchObject({ status: 2 });
  await press(page, "Hủy đơn và hoàn cọc");
  await expect(page.getByText(/Khách được hoàn 150\.001/)).toBeVisible();
  expect((await refunds("paying"))[0]).toMatchObject({ refundAmount: 150001 });

  await openCancel(page, "ending");
  await live.sql("UPDATE tb_booking SET status = 4 WHERE id = ?", [fixture.bookings.ending.id]);
  await press(page, "Hủy đơn và hoàn cọc");
  await expect(page.getByText(/không còn hủy được/)).toBeVisible();
  expect(await refunds("ending")).toHaveLength(0);
});

test("locking shows whom it affects and cancels only bookings to come", async ({ page }) => {
  await signIn(page, "admin");
  await page.goto("/admin/locations?limit=50");
  await row(page, "Nhà Hai").getByLabel("Khóa địa điểm").click();
  await expect(page.getByText(/2 đơn sắp tới · 1 đơn đã trả cọc · Tổng cọc 150\.001/)).toBeVisible();
  await page.getByLabel(/Hủy hết/).check();
  await page.getByLabel("Lý do").fill("Vi phạm an toàn");
  await page.getByRole("dialog").getByRole("button", { name: "Khóa địa điểm" }).click();
  await expect(page.getByText(/Đã hủy 2 đơn · 0 đơn lỗi · Còn 0 đơn/)).toBeVisible();
  for (const name of ["upcomingPaid", "upcomingUnpaid"] as const)
    expect(await booking(name)).toMatchObject({ status: 3, cancelReason: "Vi phạm an toàn" });
  expect(await booking("staying")).toMatchObject({ status: 5 });
  expect(await refunds("upcomingPaid")).toHaveLength(1);
  expect(await refunds("upcomingUnpaid")).toHaveLength(0);
});

test("bookings kept at first can be cancelled while the place stays locked", async ({ page }) => {
  await signIn(page, "admin");
  await page.goto("/admin/locations?limit=50");
  await row(page, "Nhà Ba").getByLabel("Khóa địa điểm").click();
  await page.getByLabel("Giữ các đơn này").check();
  await page.getByLabel("Lý do").fill("Chờ kiểm tra");
  await page.getByRole("dialog").getByRole("button", { name: "Khóa địa điểm" }).click();
  await expect(page.getByText("Đã khóa địa điểm thành công.")).toBeVisible();
  expect(await booking("kept")).toMatchObject({ status: 2 });

  await page.goto("/admin/locations?limit=50&status=locked");
  await row(page, "Nhà Ba").getByRole("button").first().click();
  await press(page, "Hủy đơn sắp tới");
  await page.getByLabel("Lý do").fill("Đóng cửa");
  await press(page, "Hủy 1 đơn");
  await expect(page.getByText(/Đã hủy 1 đơn · 0 đơn lỗi · Còn 0 đơn/)).toBeVisible();
  expect(await booking("kept")).toMatchObject({ status: 3, cancelReason: "Đóng cửa" });
  expect((await live.sql("SELECT isLocked FROM tb_location WHERE name = 'Nhà Ba'", []))[0]).toMatchObject({ isLocked: 1 });
});

test("the owner gets from the bell to the cancelled booking and the locked place", async ({ page }) => {
  await signIn(page, "owner");
  const { code } = fixture.bookings.paid;
  const open = async (text: string | RegExp) => {
    await page.getByRole("button", { name: "Thông báo" }).first().click();
    await page.getByLabel("Danh sách thông báo").getByRole("button").filter({ hasText: text }).first().click();
  };
  await open(code);
  await expect(page).toHaveURL(new RegExp(`/owner/bookings\\?search=${code}$`));
  await expect(row(page, code)).toHaveCount(1);
  await expect(page.locator("tbody tr.ant-table-row")).toHaveCount(1);

  await page.goto("/owner/dashboard");
  await open(/"Nhà Hai" bị khóa/);
  await expect(page).toHaveURL(/\/owner\/locations\?status=locked$/);
  await expect(row(page, "Nhà Hai")).toHaveCount(1);
});

test("an owner reports a guest who did not come", async ({ page }) => {
  const { code } = fixture.bookings.absent;
  await signIn(page, "owner");
  await page.goto(`/owner/bookings?search=${code}`);
  await row(page, code).getByRole("button", { name: /Báo khách không đến/ }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Báo khách không đến" }).click();
  await expect(page.getByText(/Khách có thể phản hồi tới/)).toBeVisible();
  await expect(row(page, code)).toContainText("Chờ khách phản hồi");
  expect(await booking("absent")).toMatchObject({
    status: 6,
    noShowState: "WAITING_GUEST",
    noShowBy: fixture.owner.id,
  });
  expect(await payouts("absent")).toHaveLength(0);
  // What the guest wrote is for the admins only.
  await page.goto(`/owner/bookings?search=${fixture.bookings.notCome.code}`);
  await row(page, fixture.bookings.notCome.code).getByRole("button").first().click();
  await expect(page.getByRole("dialog")).toContainText("Tranh chấp");
  await expect(page.getByText("Tôi có ảnh tại quầy")).toHaveCount(0);
});

test("an admin decides disputes both ways", async ({ page }) => {
  await signIn(page, "admin");
  await page.goto("/admin/bookings");
  await page.getByRole("button", { name: /2 đơn tranh chấp/ }).click();
  await expect(page.locator("tbody tr.ant-table-row")).toHaveCount(2);

  const decide = async (name: Name, choice: RegExp) => {
    await row(page, fixture.bookings[name].code).getByRole("button", { name: "Xem" }).click();
    await expect(page.getByText("Tôi có ảnh tại quầy")).toBeVisible();
    await press(page, "Kết luận tranh chấp");
    await page.getByRole("radio", { name: choice }).check();
    await page.getByLabel("Ghi chú").fill("Đã xem camera");
    await press(page, "Gửi kết luận");
    await expect(row(page, fixture.bookings[name].code)).toHaveCount(0);
  };
  await decide("notCome", /Khách không đến/);
  expect(await booking("notCome")).toMatchObject({ status: 6, noShowState: "CLOSED" });
  const paid = await payouts("notCome");
  expect(paid).toHaveLength(1);
  expect(paid[0]).toMatchObject({ amount: 75000, ownerId: fixture.owner.id });

  await decide("stayed", /Khách đã đến ở/);
  expect(await booking("stayed")).toMatchObject({ status: 4 });
  expect(await payouts("stayed")).toHaveLength(0);
  expect(await refunds("stayed")).toHaveLength(0);
  await expect(page.getByRole("button", { name: /đơn tranh chấp/ })).toHaveCount(0);
});
