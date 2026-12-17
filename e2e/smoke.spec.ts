import { expect, test } from "@playwright/test";

test.describe("StayHub CMS smoke", () => {
  test("redirects unauthenticated root to login page", async ({ page }) => {
    await page.goto("/");

    await expect(page).toHaveURL(/\/login$/);
    await expect(
      page.getByRole("heading", { name: "StayHub CMS" }),
    ).toBeVisible();
    await expect(
      page.getByPlaceholder("admin@stayhub.vn hoặc tài khoản chủ cơ sở"),
    ).toBeVisible();
    await expect(page.getByPlaceholder("Nhập mật khẩu")).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Đăng nhập hệ thống" }),
    ).toBeVisible();
  });

  test("validates required login fields on empty submit", async ({ page }) => {
    await page.goto("/login");

    await page.getByRole("button", { name: "Đăng nhập hệ thống" }).click();

    await expect(
      page.getByText("Vui lòng nhập email đăng nhập."),
    ).toBeVisible();
    await expect(page.getByText("Vui lòng nhập mật khẩu.")).toBeVisible();
  });
});
