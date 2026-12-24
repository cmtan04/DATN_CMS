import { expect, test } from "@playwright/test";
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
}

const live = new LiveBackend<Ready>();
let fixture: Ready;
test.beforeAll(async () => {
  test.setTimeout(90_000); // the migrations alone may take half a minute
  fixture = await live.start();
});
test.afterAll(() => live.stop());

const requests = () =>
  live.sql("SELECT * FROM tb_account_unlock_request WHERE userId = ? ORDER BY id", [fixture.owner.id]);
const account = async () =>
  (await live.sql("SELECT status, lockReason FROM tb_user_default WHERE id = ?", [fixture.owner.id]))[0];

test("a locked owner asks on the sign-in page, is refused, asks again and gets in", async ({ browser }) => {
  const newPage = async () => (await browser.newContext()).newPage();
  const admin = await newPage();
  const owner = await newPage();
  await signInAs(admin, fixture.admin.email, fixture.password, "/admin");
  const row = admin.locator("tbody tr.ant-table-row").filter({ hasText: fixture.owner.email });

  await admin.goto("/admin/users?limit=50");
  await row.getByLabel("Khóa tài khoản").click();
  await admin.getByLabel("Lý do").fill("  Đăng nội dung sai ");
  await admin.getByRole("dialog").getByRole("button", { name: "Khóa tài khoản" }).click();
  await expect(admin.getByText("Đã khóa tài khoản người dùng.")).toBeVisible();
  expect(await account()).toEqual({ status: 2, lockReason: "Đăng nội dung sai" });

  await owner.goto("/login");
  const email = owner.getByPlaceholder("admin@stayhub.vn hoặc tài khoản chủ cơ sở");
  const signIn = async (password: string) => {
    await email.fill(fixture.owner.email);
    await owner.getByPlaceholder("Nhập mật khẩu").fill(password);
    await press(owner, "Đăng nhập hệ thống");
  };
  // Someone without the password learns nothing about the lock.
  await signIn("Wrong-password-1");
  await expect(owner.getByRole("alert")).toBeVisible();
  await expect(owner.getByText(/Đăng nội dung sai/)).toHaveCount(0);

  await signIn(fixture.password);
  await expect(owner.getByText(/Đăng nội dung sai/)).toBeVisible();
  const ask = async (message: string) => {
    await owner.getByLabel("Lời nhắn cho quản trị viên").fill(message);
    await press(owner, "Gửi yêu cầu mở khóa");
    await expect(owner.getByText(/Đang chờ quản trị viên xử lý/)).toBeVisible();
  };
  await ask("Tôi đã gỡ nội dung");
  const told = await live.sql("SELECT userId FROM tb_notification WHERE type = ?", ["ACCOUNT_UNLOCK_REQUESTED"]);
  expect(told.map(({ userId }) => userId)).toContain(fixture.admin.id);

  await admin.goto("/admin/unlock-requests?tab=accounts");
  const tab = admin.getByRole("tab", { name: /Tài khoản/ });
  await expect(tab.getByText("1 đang chờ")).toBeVisible();
  await row.getByRole("button", { name: "Từ chối" }).click();
  await admin.getByLabel("Lý do từ chối").fill("Vẫn còn một bài");
  await press(admin, "Từ chối yêu cầu");
  await expect(tab.getByText("0 đang chờ")).toBeVisible();

  await press(owner, "Kiểm tra lại");
  await expect(owner.getByText(/Vẫn còn một bài/)).toBeVisible();
  await ask("Đã gỡ nốt");

  await admin.reload();
  await row.getByRole("button", { name: "Mở khóa" }).click();
  await admin.locator(".ant-modal-confirm").getByRole("button", { name: "Mở khóa" }).click();
  await expect(tab.getByText("0 đang chờ")).toBeVisible();
  expect(await requests()).toMatchObject([
    { status: "REJECTED", rejectReason: "Vẫn còn một bài", decidedBy: fixture.admin.id },
    { status: "APPROVED", message: "Đã gỡ nốt", decidedBy: fixture.admin.id },
  ]);
  expect(await account()).toEqual({ status: 0, lockReason: null });

  await press(owner, "Kiểm tra lại");
  await expect(owner).toHaveURL(/\/owner\/dashboard$/);
});
