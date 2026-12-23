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
type Running = { id: number; reference: string };
interface Ready {
  type: "ready";
  admin: Account;
  owner: Account;
  password: string;
  transferIds: {
    refunds: Record<"sent" | "unknownBank" | "changed" | "batch" | "badAccount", number>;
    payouts: Record<"manual" | "batch" | "noShow", number> &
      Record<"stuckSent" | "stuckLost" | "queued", Running>;
  };
}

const live = new LiveBackend<Ready>();
let fixture: Ready;
test.beforeAll(async () => {
  test.setTimeout(90_000); // the migrations alone may take half a minute
  fixture = await live.start("./cms-payouts-live-backend.cjs");
});
test.afterAll(() => live.stop());

const one = async (table: string, id: number) =>
  (await live.sql(`SELECT * FROM ${table} WHERE id = ?`, [id]))[0];
const refund = (id: number) => one("tb_refund_request", id);
const payout = (id: number) => one("tb_owner_payout", id);
const transfers = (kind: string, id: number) =>
  live.sql(
    "SELECT * FROM tb_bank_transfer WHERE kind = ? AND sourceId = ? ORDER BY attempt",
    [kind, id],
  );
const signIn = async (page: Page, account: Account, home: string) => {
  await signInAs(page, account.email, fixture.password, home);
  await page.goto(`${home}/${home === "/admin" ? "refunds" : "payouts"}`);
};
const row = (page: Page, id: number) =>
  page.locator("tbody tr.ant-table-row").filter({ hasText: new RegExp(`#${id}(?!\\d)`) });
const view = (page: Page, id: number) =>
  row(page, id).getByRole("button", { name: "Xem" }).click();
const approveOpen = async (page: Page) => {
  await press(page, "Duyệt chuyển tự động");
  await press(page, "Duyệt và chuyển tiền");
};
const recordTransfer = async (page: Page, reference: string) => {
  await page.getByLabel("Mã giao dịch ngân hàng").fill(reference);
  await press(page, "Ghi nhận đã chuyển");
  await press(page, "Đã chuyển đủ");
};

test("without a channel only manual transfers work, and an unsent one is cancelled", async ({ page }) => {
  const { queued } = fixture.transferIds.payouts;
  await signIn(page, fixture.admin, "/admin");
  await page.goto("/admin/payouts");
  await expect(page.getByText("Kênh chi tự động chưa được cấu hình.")).toBeVisible();

  await view(page, queued.id);
  await press(page, "Hủy lệnh");
  await press(page, "Xác nhận hủy lệnh");
  await expect(page.getByText("Đã hủy lệnh chuyển.")).toBeVisible();
  await expect(row(page, queued.id)).toContainText("Chuyển lỗi");
  expect((await transfers("OWNER_PAYOUT", queued.id))[0]).toMatchObject({ status: "FAILED" });

  await view(page, queued.id);
  await expect(page.getByRole("button", { name: "Duyệt chuyển tự động" })).toBeDisabled();
  await press(page, "Nhận chuyển tay");
  await page.getByLabel(new RegExp(`Đã tra ${queued.reference}`)).check();
  await press(page, "Xác nhận nhận chuyển tay");
  await expect(page.getByRole("dialog").getByText("1111122222")).toBeVisible();
  await recordTransfer(page, "FT-HAND-1");
  await expect(row(page, queued.id)).toContainText("Đã chi");
});

test("refunds are approved one by one and together", async ({ page }) => {
  const ids = fixture.transferIds.refunds;
  await live.fake({ channel: "channel-e2e" });
  await signIn(page, fixture.admin, "/admin");
  await expect(page.getByText("50.000.000")).toBeVisible();

  await view(page, ids.sent);
  await approveOpen(page);
  // The list reads the result by itself.
  await expect(row(page, ids.sent)).toContainText("Đã hoàn tiền", { timeout: 25_000 });
  const sent = await transfers("REFUND", ids.sent);
  expect(sent).toHaveLength(1);
  expect(sent[0]).toMatchObject({
    status: "SUCCEEDED",
    sendCount: 1,
    amount: 101000,
    bankBin: "970436",
    accountNumber: "0011223344",
    approvedBy: fixture.admin.id,
  });

  // The guest changed the account while the window was open.
  await view(page, ids.changed);
  await live.sql("UPDATE tb_refund_request SET accountNumber = '9988776655' WHERE id = ?", [ids.changed]);
  await approveOpen(page);
  await expect(page.locator(".ant-message-error")).toBeVisible();
  expect(await transfers("REFUND", ids.changed)).toHaveLength(0);
  await page.locator(".ant-modal-close").first().click();

  await view(page, ids.unknownBank);
  await page.getByLabel("Ngân hàng nhận tiền").click();
  await page.keyboard.type("Techcombank");
  await page.keyboard.press("Enter");
  await approveOpen(page);
  await expect
    .poll(async () => (await refund(ids.unknownBank)).status)
    .toBe("COMPLETED");
  expect((await transfers("REFUND", ids.unknownBank))[0]).toMatchObject({ bankBin: "970407" });

  await press(page, "Duyệt tất cả");
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText(`#${ids.badAccount}: Số tài khoản không hợp lệ`)).toBeVisible();
  await dialog.getByRole("button", { name: /^Duyệt 2 khoản · 207\.000/ }).click();
  await expect(page.getByText(/Đã duyệt 2 khoản/)).toBeVisible();
  await expect.poll(async () => (await refund(ids.batch)).status).toBe("COMPLETED");
  await expect.poll(async () => (await refund(ids.changed)).status).toBe("COMPLETED");
  expect((await transfers("REFUND", ids.changed))[0]).toMatchObject({ accountNumber: "9988776655" });
  expect(await refund(ids.badAccount)).toMatchObject({ status: "PENDING" });
});

test("owner payouts are approved, and unclear ones are settled by an admin", async ({ page }) => {
  const ids = fixture.transferIds.payouts;
  await live.fake({ channel: "channel-e2e" });
  await signIn(page, fixture.admin, "/admin");
  await page.goto("/admin/payouts");

  await press(page, "Duyệt tất cả");
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText(`#${ids.noShow}: Khách không đến, cần xem và duyệt riêng`)).toBeVisible();
  await expect(dialog.getByText(`#${ids.manual}: Chủ cơ sở chưa khai tài khoản`)).toBeVisible();
  await dialog.getByRole("button", { name: /^Duyệt 1 khoản · 202\.000/ }).click();
  await expect.poll(async () => (await payout(ids.batch)).status).toBe("PAID");

  await view(page, ids.noShow);
  await expect(dialog.getByText("Khách không phản hồi")).toBeVisible();
  await approveOpen(page);
  await expect.poll(async () => (await payout(ids.noShow)).status).toBe("PAID");

  // payOS paid, but its answer was lost.
  await view(page, ids.stuckSent.id);
  await page.getByLabel("Tiền đã chuyển").check();
  await page.getByLabel("Mã giao dịch của ngân hàng").fill("FT-FOUND");
  await page.getByLabel("Căn cứ kết luận").fill("Sao kê 21/12");
  await press(page, "Gửi kết luận");
  await press(page, "Xác nhận kết luận");
  await expect(page.getByText("Đã ghi nhận kết luận.").last()).toBeVisible();
  expect(await payout(ids.stuckSent.id)).toMatchObject({
    status: "PAID",
    transferReference: "FT-FOUND",
  });

  // "Not sent" needs a day without a trace on payOS.
  const { id } = ids.stuckLost;
  await view(page, id);
  await page.getByLabel("Tiền chưa chuyển").check();
  await page.getByLabel("Căn cứ kết luận").fill("payOS không có lệnh");
  await press(page, "Gửi kết luận");
  await press(page, "Xác nhận kết luận");
  await expect(page.getByText(/Hãy đợi đủ 24 giờ/)).toBeVisible();
  await expect(page.getByLabel("Căn cứ kết luận")).toHaveValue("payOS không có lệnh");
  await live.sql("UPDATE tb_bank_transfer SET sentAt = ? WHERE sourceId = ? AND kind = 'OWNER_PAYOUT'", [
    new Date(Date.now() - 25 * 3_600_000).toISOString().slice(0, 19).replace("T", " "),
    id,
  ]);
  await press(page, "Gửi kết luận");
  await page.getByRole("button", { name: "Xác nhận kết luận" }).last().click();
  await expect(page.getByText("Đã ghi nhận kết luận.").last()).toBeVisible();
  await expect(row(page, id)).toContainText("Chuyển lỗi");
});

test("an owner sets an account, is paid by hand and sees it", async ({ page }) => {
  const { manual } = fixture.transferIds.payouts;
  await signIn(page, fixture.owner, "/owner");
  await press(page, "Khai tài khoản");
  await page.getByLabel("Ngân hàng", { exact: true }).click();
  await page.keyboard.type("Vietcombank");
  await page.keyboard.press("Enter");
  await page.getByLabel("Số tài khoản").fill("5555 666677");
  await page.getByLabel("Tên chủ tài khoản").fill("chu mot");
  const password = page.getByLabel("Mật khẩu hiện tại");
  await password.fill("sai-mat-khau");
  await press(page, "Lưu tài khoản");
  await expect(page.locator(".ant-message-error")).toBeVisible();
  await expect(password).toHaveValue("");
  await expect(page.getByLabel("Số tài khoản")).toHaveValue("5555 666677");
  await password.fill(fixture.password);
  await press(page, "Lưu tài khoản");
  await expect(page.getByText("Vietcombank ****6677")).toBeVisible();
  await expect(page.getByText("201.000").first()).toBeVisible();

  await page.evaluate(() => localStorage.clear());
  await signIn(page, fixture.admin, "/admin");
  await page.goto("/admin/payouts?status=PENDING");
  await view(page, manual);
  await press(page, "Nhận chuyển tay");
  await expect(page.getByRole("dialog").getByText("5555666677")).toBeVisible();
  await press(page, "Trả lại");
  await page.getByLabel("Lý do trả lại").fill("Chưa đủ số dư");
  await page.getByLabel("Tôi chắc chắn chưa chuyển tiền").check();
  await press(page, "Xác nhận trả lại");
  await expect(row(page, manual)).toContainText("Chờ chi");
  await view(page, manual);
  await expect(page.getByText(/Chưa đủ số dư/)).toBeVisible();
  await press(page, "Nhận chuyển tay");
  await recordTransfer(page, "FT-HAND-2");
  await expect(page.getByText("Đã ghi nhận chi trả.")).toBeVisible();
  expect(await payout(manual)).toMatchObject({
    status: "PAID",
    transferReference: "FT-HAND-2",
    claimVersion: 2,
  });

  await page.evaluate(() => localStorage.clear());
  await signInAs(page, fixture.owner.email, fixture.password, "/owner");
  await page.getByRole("button", { name: "Thông báo" }).first().click();
  await page.locator(".cms-notification-list__item").filter({ hasText: "FT-HAND-2" }).click();
  await expect(page).toHaveURL(/\/owner\/payouts$/);
  await expect(page.getByRole("row", { name: /FT-HAND-2/ })).toContainText("Đã nhận");
});
