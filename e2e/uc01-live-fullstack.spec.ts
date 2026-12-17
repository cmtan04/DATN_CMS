import { execFileSync } from "node:child_process";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";

const CURRENT_DIR = path.dirname(fileURLToPath(import.meta.url));
const HELPER_PATH = path.resolve(
  CURRENT_DIR,
  "../../be-datn/test/live-db-helper.cjs",
);

function dbHelper(...args: string[]): string {
  return execFileSync("node", [HELPER_PATH, ...args], {
    encoding: "utf8",
  }).trim();
}

test.describe("cms-datn UC-01 Live Full-Stack E2E (BE + MySQL)", () => {
  test.skip(
    process.env.LIVE_E2E !== "1",
    "Set LIVE_E2E=1 with live be-datn server running on VITE_API_BASE_URL",
  );
  test.setTimeout(90_000);

  const ts = Date.now();
  const prefix = `e2e-uc01-cms-${ts}-`;
  const custEmail = `${prefix}cust@example.com`;
  const ownerEmail = `${prefix}owner@example.com`;
  const adminEmail = `${prefix}admin@example.com`;
  const guestOwnerEmail = `${prefix}guest-owner@example.com`;
  const initPass = "OwnerPass1";
  const changedPass = "OwnerNew23";
  const resetPass = "Recovered99";

  test.beforeAll(() => {
    dbHelper("seed-user", custEmail, initPass, "2", "1");
    dbHelper("seed-user", ownerEmail, initPass, "1", "1");
    dbHelper("seed-user", adminEmail, initPass, "0", "1");
  });

  test.afterAll(() => {
    dbHelper("cleanup", prefix);
  });

  test("executes UC-01.1 (Customer block + Owner & Admin sign-in) -> UC-01.4 -> UC-01.3 -> UC-01.2 -> UC-01.5 -> UC-01.7", async ({
    page,
  }) => {
    // 1. UC-01.1: Live BE rejects Customer login on CMS (audience='cms'), then permits Owner login
    await page.goto("/login");
    await page
      .getByPlaceholder("admin@stayhub.vn hoặc tài khoản chủ cơ sở")
      .fill(custEmail);
    await page.getByPlaceholder("Nhập mật khẩu").fill(initPass);
    await page.getByRole("button", { name: "Đăng nhập hệ thống" }).click();

    await expect(
      page.locator(".ant-alert").getByText(/not authorized to access CMS|không được phép truy cập CMS/i),
    ).toBeVisible();
    expect(
      await page.evaluate(() => localStorage.getItem("accessToken")),
    ).toBeNull();

    await page
      .getByPlaceholder("admin@stayhub.vn hoặc tài khoản chủ cơ sở")
      .fill(ownerEmail);
    await page.getByPlaceholder("Nhập mật khẩu").fill(initPass);
    await page.getByRole("button", { name: "Đăng nhập hệ thống" }).click();

    await expect(page).toHaveURL(/\/owner\/dashboard$/);
    await expect(page.getByText("E2E Test User")).toBeVisible();

    // 2. UC-01.4: Edit profile & verify persisted in MySQL (read-only email, no bio)
    await page.getByRole("button", { name: /Tài khoản cá nhân/i }).click();
    const modal = page.locator(".account-settings-modal");
    await expect(modal).toBeVisible();
    await expect(modal.getByLabel("Email")).toBeDisabled();
    await expect(modal.getByLabel(/tiểu sử|bio/i)).toHaveCount(0);

    await modal.getByLabel("Họ và tên").fill("CMS Owner Updated");
    await modal.getByLabel("Số điện thoại").fill("0987654321");
    const patchWait = page.waitForResponse(
      (r) => r.url().includes("/users/me") && r.request().method() === "PATCH",
    );
    await modal.getByRole("button", { name: "Lưu thay đổi" }).click();
    expect((await patchWait).status()).toBe(200);
    await expect(page.getByText("CMS Owner Updated")).toBeVisible();

    const updatedDbOwner = JSON.parse(dbHelper("get-user", ownerEmail)) as {
      fullName: string;
      phoneNumber: string;
    };
    expect(updatedDbOwner.fullName).toBe("CMS Owner Updated");
    expect(updatedDbOwner.phoneNumber).toBe("0987654321");

    // 3. UC-01.3: Change password live
    await modal.getByRole("tab", { name: "Đổi mật khẩu" }).click();
    await modal.getByLabel("Mật khẩu hiện tại").fill(initPass);
    await modal.getByLabel("Mật khẩu mới", { exact: true }).fill(changedPass);
    await modal.getByLabel("Xác nhận mật khẩu mới").fill(changedPass);
    const changePwWait = page.waitForResponse(
      (r) =>
        r.url().includes("/users/me/change-password") &&
        r.request().method() === "POST",
    );
    await modal.getByRole("button", { name: "Cập nhật mật khẩu" }).click();
    expect((await changePwWait).status()).toBe(200);
    await expect(page.getByText("Đổi mật khẩu thành công.")).toBeVisible();

    await page
      .locator(".account-settings-modal .ant-modal-close")
      .click();

    // 4. UC-01.2: Logout clears tokens and blacklists live JWT
    await page.getByRole("button", { name: "Đăng xuất" }).click();
    const logoutWait = page.waitForResponse(
      (r) =>
        r.url().includes("/auth/logout") && r.request().method() === "POST",
    );
    await page
      .locator(".ant-modal-confirm")
      .getByRole("button", { name: "Đăng xuất" })
      .click();
    expect((await logoutWait).status()).toBe(200);
    await expect(page).toHaveURL(/\/login$/);
    expect(
      await page.evaluate(() => localStorage.getItem("accessToken")),
    ).toBeNull();

    // Verify Admin login also succeeds under audience='cms', then logout
    await page
      .getByPlaceholder("admin@stayhub.vn hoặc tài khoản chủ cơ sở")
      .fill(adminEmail);
    await page.getByPlaceholder("Nhập mật khẩu").fill(initPass);
    await page.getByRole("button", { name: "Đăng nhập hệ thống" }).click();
    await expect(page).toHaveURL(/\/admin/);

    await page.getByRole("button", { name: "Đăng xuất" }).click();
    await page
      .locator(".ant-modal-confirm")
      .getByRole("button", { name: "Đăng xuất" })
      .click();
    await expect(page).toHaveURL(/\/login$/);

    // 5. UC-01.5: Forgot password (RESET OTP from MySQL) -> Reset -> Sign-In with new password
    await page.getByRole("link", { name: "Quên mật khẩu?" }).click();
    await expect(page).toHaveURL(/\/forgot-password$/);

    await page.getByLabel("Email đã đăng ký").fill(ownerEmail);
    const sendResetWait = page.waitForResponse(
      (r) =>
        r.url().includes("/otp/send") && r.request().method() === "POST",
    );
    await page.getByRole("button", { name: "Gửi mã OTP" }).click();
    expect((await sendResetWait).status()).toBe(200);

    const resetOtp = dbHelper("get-otp", ownerEmail, "RESET");
    await page.getByLabel("Mã OTP 6 chữ số").fill(resetOtp);
    const verifyResetWait = page.waitForResponse(
      (r) =>
        r.url().includes("/otp/verify") && r.request().method() === "POST",
    );
    await page.getByRole("button", { name: "Xác thực OTP" }).click();
    expect((await verifyResetWait).status()).toBe(200);

    await page.getByLabel("Mật khẩu mới", { exact: true }).fill(resetPass);
    await page.getByLabel("Xác nhận mật khẩu mới").fill(resetPass);
    const resetPwWait = page.waitForResponse(
      (r) =>
        r.url().includes("/auth/reset-password") &&
        r.request().method() === "POST",
    );
    await page.getByRole("button", { name: "Đặt lại mật khẩu" }).click();
    expect((await resetPwWait).status()).toBe(200);

    await page.getByRole("button", { name: "Quay lại đăng nhập" }).click();
    await expect(page).toHaveURL(/\/login$/);

    await page
      .getByPlaceholder("admin@stayhub.vn hoặc tài khoản chủ cơ sở")
      .fill(ownerEmail);
    await page.getByPlaceholder("Nhập mật khẩu").fill(resetPass);
    await page.getByRole("button", { name: "Đăng nhập hệ thống" }).click();
    await expect(page).toHaveURL(/\/owner\/dashboard$/);

    await page.getByRole("button", { name: "Đăng xuất" }).click();
    await page
      .locator(".ant-modal-confirm")
      .getByRole("button", { name: "Đăng xuất" })
      .click();
    await expect(page).toHaveURL(/\/login$/);

    // 6. UC-01.7: Guest Owner Registration with real OWN OTP in MySQL
    await page
      .getByRole("link", { name: "Đăng ký trở thành Chủ cơ sở" })
      .click();
    await expect(page).toHaveURL(/\/register-owner$/);

    await page.getByLabel("Họ và tên").fill("Đối Tác Live CMS");
    await page.getByLabel("Số điện thoại").fill("0912345678");
    await page.getByLabel("Email").fill(guestOwnerEmail);
    await page.getByLabel("Mật khẩu", { exact: true }).fill("PartnerPass1");
    await page.getByLabel("Xác nhận mật khẩu").fill("PartnerPass1");
    await page.getByLabel("Tên cơ sở kinh doanh").fill("Live CMS Villa");
    await page
      .getByLabel("Địa chỉ cơ sở kinh doanh")
      .fill("100 Trần Hưng Đạo, Hà Nội");

    const sendOwnWait = page.waitForResponse(
      (r) =>
        r.url().includes("/otp/send") && r.request().method() === "POST",
    );
    await page
      .getByRole("button", { name: "Tiếp tục xác thực Email OTP" })
      .click();
    expect((await sendOwnWait).status()).toBe(200);

    const ownOtp = dbHelper("get-otp", guestOwnerEmail, "OWN");
    await page.getByLabel("Mã OTP 6 chữ số").fill(ownOtp);
    const ownerRegWait = page.waitForResponse(
      (r) =>
        r.url().includes("/auth/owner-register") &&
        r.request().method() === "POST",
    );
    await page.getByRole("button", { name: "Hoàn tất đăng ký" }).click();
    expect((await ownerRegWait).status()).toBe(201);

    await expect(
      page.getByText("Hồ sơ đăng ký Chủ cơ sở đã được gửi"),
    ).toBeVisible();
  });
});
