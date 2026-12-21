import { expect, test } from "@playwright/test";

const STORAGE_KEY = "stayhub-cms-theme";

test.describe("StayHub CMS Light & Dark Theme", () => {
  test("follows OS dark preference when no theme is stored", async ({
    browser,
  }) => {
    const context = await browser.newContext({ colorScheme: "dark" });
    const page = await context.newPage();

    await page.goto("/login");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect(page.getByTestId("theme-toggle")).toHaveAttribute(
      "aria-label",
      "Chuyển sang chế độ sáng",
    );

    await context.close();
  });

  test("toggles theme on login page and persists across reloads", async ({
    browser,
  }) => {
    const context = await browser.newContext({ colorScheme: "light" });
    const page = await context.newPage();

    await page.goto("/login");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");

    const toggle = page.getByTestId("theme-toggle");
    await expect(toggle).toHaveAttribute(
      "aria-label",
      "Chuyển sang chế độ tối",
    );

    await toggle.click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect
      .poll(() => page.evaluate((key) => localStorage.getItem(key), STORAGE_KEY))
      .toBe("dark");

    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

    await page.getByTestId("theme-toggle").click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await expect
      .poll(() => page.evaluate((key) => localStorage.getItem(key), STORAGE_KEY))
      .toBe("light");

    await context.close();
  });
});
