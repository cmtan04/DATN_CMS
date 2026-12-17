import { expect, test, type Page, type Route } from "@playwright/test";

const ownerUser = {
  id: 101,
  email: "owner@stayhub.vn",
  userRole: 1,
  status: 1,
  ownerRequestStatus: 2,
  profile: {
    fullName: "Nguyễn Văn Chủ",
    phoneNumber: "0912345678",
    avatarUrl: "https://cdn.example.com/old.png",
  },
};

const isApiRequest = (route: Route) => {
  const type = route.request().resourceType();
  return type === "xhr" || type === "fetch" || type === "eventsource";
};

async function mockCommonAuthenticatedApis(page: Page) {
  await page.route("**/notifications/me", async (route) => {
    if (!isApiRequest(route)) {
      await route.fallback();
      return;
    }
    await route.fulfill({ json: [] });
  });
  await page.route("**/notifications/stream/**", async (route) => {
    if (!isApiRequest(route)) {
      await route.fallback();
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: "text/event-stream",
      body: ": keepalive\n\n",
    });
  });
  await page.route("**/owner/**", async (route) => {
    if (!isApiRequest(route)) {
      await route.fallback();
      return;
    }
    await route.fulfill({
      json: { data: [], meta: { total: 0, page: 1, limit: 10, totalPages: 0 } },
    });
  });
  await page.route("**/admin/**", async (route) => {
    if (!isApiRequest(route)) {
      await route.fallback();
      return;
    }
    await route.fulfill({
      json: { data: [], meta: { total: 0, page: 1, limit: 10, totalPages: 0 } },
    });
  });
}

test.describe("StayHub CMS UC-01 Account Management", () => {
  test("UC-01.1 & UC-01.2: Owner login sends audience 'cms', rejects Customer cleanly, handles 401 refresh expiry, and performs resilient logout", async ({
    page,
  }) => {
    await mockCommonAuthenticatedApis(page);

    let capturedSignInBody: Record<string, unknown> | null = null;
    let logoutCalledWith: { body: unknown; auth: string | undefined } | null = null;
    let logoutStatus = 200;

    await page.route("**/auth/sign-in", async (route) => {
      if (!isApiRequest(route)) {
        await route.fallback();
        return;
      }
      const body = route.request().postDataJSON() as Record<string, unknown>;
      capturedSignInBody = body;

      if (body.email === "customer@stayhub.vn") {
        await route.fulfill({
          status: 403,
          json: { message: "Tài khoản Khách hàng không được phép truy cập CMS." },
        });
        return;
      }

      await route.fulfill({
        json: {
          accessToken: "cms-access-token",
          refreshToken: "cms-refresh-token",
          message: "Signed in",
        },
      });
    });

    await page.route("**/users/me", async (route) => {
      if (!isApiRequest(route)) {
        await route.fallback();
        return;
      }
      if (route.request().method() === "GET") {
        await route.fulfill({ json: ownerUser });
        return;
      }
      await route.fallback();
    });

    await page.route("**/auth/logout", async (route) => {
      if (!isApiRequest(route)) {
        await route.fallback();
        return;
      }
      logoutCalledWith = {
        body: route.request().postDataJSON(),
        auth: route.request().headers()["authorization"],
      };
      await route.fulfill({
        status: logoutStatus,
        json:
          logoutStatus === 200
            ? { message: "Logged out successfully" }
            : { message: "Unauthorized" },
      });
    });

    // 1. Customer rejection leaves localStorage empty
    await page.goto("/login");
    await page
      .getByPlaceholder("admin@stayhub.vn hoặc tài khoản chủ cơ sở")
      .fill("customer@stayhub.vn");
    await page.getByPlaceholder("Nhập mật khẩu").fill("Customer1");
    await page.getByRole("button", { name: "Đăng nhập hệ thống" }).click();

    await expect(
      page.getByText("Tài khoản Khách hàng không được phép truy cập CMS."),
    ).toBeVisible();
    await expect(page).toHaveURL(/\/login$/);
    expect(capturedSignInBody).toMatchObject({ audience: "cms" });
    expect(
      await page.evaluate(() => ({
        access: localStorage.getItem("accessToken"),
        refresh: localStorage.getItem("refreshToken"),
      })),
    ).toEqual({ access: null, refresh: null });

    // 2. Owner login succeeds and displays nested profile fullName in SideBar
    await page
      .getByPlaceholder("admin@stayhub.vn hoặc tài khoản chủ cơ sở")
      .fill("owner@stayhub.vn");
    await page.getByPlaceholder("Nhập mật khẩu").fill("OwnerPass1");
    await page.getByRole("button", { name: "Đăng nhập hệ thống" }).click();

    await expect(page).toHaveURL(/\/owner\/dashboard$/);
    await expect(page.getByText("Nguyễn Văn Chủ")).toBeVisible();
    expect(capturedSignInBody).toMatchObject({
      email: "owner@stayhub.vn",
      audience: "cms",
    });

    // 3. Logout calls POST /auth/logout and clears tokens
    await page.getByRole("button", { name: "Đăng xuất" }).click();
    await page
      .locator(".ant-modal-confirm")
      .getByRole("button", { name: "Đăng xuất" })
      .click();

    await expect(page).toHaveURL(/\/login$/);
    expect(logoutCalledWith).toEqual({
      body: { refreshToken: "cms-refresh-token" },
      auth: "Bearer cms-access-token",
    });
    expect(
      await page.evaluate(() => ({
        access: localStorage.getItem("accessToken"),
        refresh: localStorage.getItem("refreshToken"),
      })),
    ).toEqual({ access: null, refresh: null });

    // 4. Resilient logout even when server returns 401
    logoutStatus = 401;
    await page
      .getByPlaceholder("admin@stayhub.vn hoặc tài khoản chủ cơ sở")
      .fill("owner@stayhub.vn");
    await page.getByPlaceholder("Nhập mật khẩu").fill("OwnerPass1");
    await page.getByRole("button", { name: "Đăng nhập hệ thống" }).click();
    await expect(page).toHaveURL(/\/owner\/dashboard$/);

    await page.getByRole("button", { name: "Đăng xuất" }).click();
    await page
      .locator(".ant-modal-confirm")
      .getByRole("button", { name: "Đăng xuất" })
      .click();
    await expect(page).toHaveURL(/\/login$/);
    expect(
      await page.evaluate(() => localStorage.getItem("accessToken")),
    ).toBeNull();
  });

  test("UC-01.1 (5a): redirects to /login and purges tokens when refresh-token fails on 401", async ({
    page,
  }) => {
    await mockCommonAuthenticatedApis(page);

    await page.addInitScript(() => {
      localStorage.setItem("accessToken", "stale-access");
      localStorage.setItem("refreshToken", "revoked-refresh");
    });

    await page.route("**/users/me", async (route) => {
      if (!isApiRequest(route)) {
        await route.fallback();
        return;
      }
      await route.fulfill({ json: ownerUser });
    });

    await page.route("**/location-reviews/**", async (route) => {
      if (!isApiRequest(route)) {
        await route.fallback();
        return;
      }
      await route.fulfill({ status: 401, json: { message: "Expired" } });
    });
    await page.route("**/owner/location**", async (route) => {
      if (!isApiRequest(route)) {
        await route.fallback();
        return;
      }
      await route.fulfill({ status: 401, json: { message: "Expired" } });
    });
    await page.route("**/auth/refresh-token", async (route) => {
      if (!isApiRequest(route)) {
        await route.fallback();
        return;
      }
      await route.fulfill({ status: 401, json: { message: "Revoked" } });
    });

    await page.goto("/owner/reviews");
    await expect(page).toHaveURL(/\/login$/);
    expect(
      await page.evaluate(() => ({
        access: localStorage.getItem("accessToken"),
        refresh: localStorage.getItem("refreshToken"),
      })),
    ).toEqual({ access: null, refresh: null });
  });

  test("UC-01.3 & UC-01.4: updates profile + avatar and changes password from AccountSettingsModal", async ({
    page,
  }) => {
    await mockCommonAuthenticatedApis(page);

    let currentProfileUser = { ...ownerUser, profile: { ...ownerUser.profile } };

    await page.addInitScript(() => {
      localStorage.setItem("accessToken", "cms-access-token");
      localStorage.setItem("refreshToken", "cms-refresh-token");
    });

    await page.route("**/users/me", async (route) => {
      if (!isApiRequest(route)) {
        await route.fallback();
        return;
      }
      if (route.request().method() === "GET") {
        await route.fulfill({ json: currentProfileUser });
        return;
      }
      if (route.request().method() === "PATCH") {
        const patchBody = route.request().postDataJSON() as Record<
          string,
          string
        >;
        currentProfileUser = {
          ...currentProfileUser,
          profile: {
            ...currentProfileUser.profile,
            ...patchBody,
          },
        };
        await route.fulfill({ json: currentProfileUser });
        return;
      }
      await route.fallback();
    });

    await page.route("**/upload/signature", async (route) => {
      if (!isApiRequest(route)) {
        await route.fallback();
        return;
      }
      await route.fulfill({
        json: {
          cloudName: "demo",
          apiKey: "key",
          timestamp: 123456,
          signature: "sig",
          folder: "general",
          resourceType: "image",
          uploadUrl: "https://cloudinary.mock.local/v1_1/demo/image/upload",
          maxFileSize: 10 * 1024 * 1024,
          allowedMimeTypes: ["image/jpeg", "image/png", "image/webp"],
        },
      });
    });

    await page.route("https://cloudinary.mock.local/**", async (route) => {
      await route.fulfill({
        json: { secure_url: "https://cdn.example.com/updated-avatar.png" },
      });
    });

    let changePasswordPayload: Record<string, string> | null = null;
    await page.route("**/users/me/change-password", async (route) => {
      if (!isApiRequest(route)) {
        await route.fallback();
        return;
      }
      changePasswordPayload = route.request().postDataJSON() as Record<
        string,
        string
      >;
      await route.fulfill({
        status: 200,
        json: { message: "Password changed successfully" },
      });
    });

    await page.goto("/owner/dashboard");
    await expect(page.getByText("Nguyễn Văn Chủ")).toBeVisible();

    await page.getByRole("button", { name: /Tài khoản cá nhân/i }).click();
    const modal = page.locator(".account-settings-modal");
    await expect(modal).toBeVisible();
    await expect(modal.getByLabel("Email")).toBeDisabled();
    await expect(modal.getByLabel(/tiểu sử|bio/i)).toHaveCount(0);

    // Upload avatar
    await modal.locator('input[data-testid="avatar-file-input"]').setInputFiles({
      name: "avatar.png",
      mimeType: "image/png",
      buffer: Buffer.from("fake-png-bytes"),
    });
    await expect(
      page.getByText(/Tải ảnh đại diện thành công/i),
    ).toBeVisible();

    // Update name and save
    await modal.getByLabel("Họ và tên").fill("Nguyễn Chủ Đã Sửa");
    await modal.getByRole("button", { name: "Lưu thay đổi" }).click();

    await expect(
      page.getByText("Cập nhật hồ sơ cá nhân thành công."),
    ).toBeVisible();
    await expect(page.getByText("Nguyễn Chủ Đã Sửa")).toBeVisible();

    // Switch to Change Password tab
    await modal.getByRole("tab", { name: "Đổi mật khẩu" }).click();
    await modal.getByLabel("Mật khẩu hiện tại").fill("OwnerPass1");
    await modal.getByLabel("Mật khẩu mới", { exact: true }).fill("NewPass123");
    await modal.getByLabel("Xác nhận mật khẩu mới").fill("NewPass123");
    await modal.getByRole("button", { name: "Cập nhật mật khẩu" }).click();

    await expect(page.getByText("Đổi mật khẩu thành công.")).toBeVisible();
    expect(changePasswordPayload).toEqual({
      currentPassword: "OwnerPass1",
      newPassword: "NewPass123",
      confirmPassword: "NewPass123",
    });
  });

  test("UC-01.5 & UC-01.7: completes forgot password and owner registration flows and blocks authenticated access to public routes", async ({
    page,
  }) => {
    await page.route("**/otp/send", async (route) => {
      if (!isApiRequest(route)) {
        await route.fallback();
        return;
      }
      await route.fulfill({ json: { success: true, message: "OTP sent" } });
    });
    await page.route("**/otp/verify", async (route) => {
      if (!isApiRequest(route)) {
        await route.fallback();
        return;
      }
      const body = route.request().postDataJSON() as { purpose?: string };
      await route.fulfill({
        json: {
          success: true,
          message: "OTP verified",
          resetToken:
            body.purpose === "OWN" ? "own-verify-tok" : "reset-verify-tok",
        },
      });
    });
    await page.route("**/auth/reset-password", async (route) => {
      if (!isApiRequest(route)) {
        await route.fallback();
        return;
      }
      await route.fulfill({ json: { message: "Password reset successfully" } });
    });
    await page.route("**/auth/owner-register", async (route) => {
      if (!isApiRequest(route)) {
        await route.fallback();
        return;
      }
      await route.fulfill({
        status: 201,
        json: {
          message: "Submitted",
          applicationId: 88,
          ownerRequestStatus: 1,
        },
      });
    });

    // 1. Forgot Password flow from LoginPage
    await page.goto("/login");
    await page.getByRole("link", { name: "Quên mật khẩu?" }).click();
    await expect(page).toHaveURL(/\/forgot-password$/);

    await page.getByLabel("Email đã đăng ký").fill("owner@stayhub.vn");
    await page.getByRole("button", { name: "Gửi mã OTP" }).click();

    await page.getByLabel("Mã OTP 6 chữ số").fill("123456");
    await page.getByRole("button", { name: "Xác thực OTP" }).click();

    await page.getByLabel("Mật khẩu mới", { exact: true }).fill("Recovered1");
    await page.getByLabel("Xác nhận mật khẩu mới").fill("Recovered1");
    await page.getByRole("button", { name: "Đặt lại mật khẩu" }).click();

    await expect(
      page.getByText("Đặt lại mật khẩu thành công"),
    ).toBeVisible();
    await page.getByRole("button", { name: "Quay lại đăng nhập" }).click();
    await expect(page).toHaveURL(/\/login$/);

    // 2. Owner Registration flow from LoginPage
    await page
      .getByRole("link", { name: "Đăng ký trở thành Chủ cơ sở" })
      .click();
    await expect(page).toHaveURL(/\/register-owner$/);

    await page.getByLabel("Họ và tên").fill("Đối Tác Mới");
    await page.getByLabel("Số điện thoại").fill("0912345678");
    await page.getByLabel("Email").fill("new-owner@stayhub.vn");
    await page.getByLabel("Mật khẩu", { exact: true }).fill("PartnerPass1");
    await page.getByLabel("Xác nhận mật khẩu").fill("PartnerPass1");
    await page.getByLabel("Tên cơ sở kinh doanh").fill("StayHub Villa");
    await page
      .getByLabel("Địa chỉ cơ sở kinh doanh")
      .fill("100 Trần Hưng Đạo, Hà Nội");
    await page
      .getByRole("button", { name: "Tiếp tục xác thực Email OTP" })
      .click();

    await page.getByLabel("Mã OTP 6 chữ số").fill("654321");
    await page.getByRole("button", { name: "Hoàn tất đăng ký" }).click();

    await expect(
      page.getByText("Hồ sơ đăng ký Chủ cơ sở đã được gửi"),
    ).toBeVisible();
    await expect(page.getByText(/#88/)).toBeVisible();

    // 3. Authenticated user visiting /forgot-password or /register-owner redirects to dashboard
    await mockCommonAuthenticatedApis(page);
    await page.route("**/users/me", async (route) => {
      if (!isApiRequest(route)) {
        await route.fallback();
        return;
      }
      await route.fulfill({ json: ownerUser });
    });
    await page.addInitScript(() => {
      localStorage.setItem("accessToken", "cms-access-token");
      localStorage.setItem("refreshToken", "cms-refresh-token");
    });

    await page.goto("/forgot-password");
    await expect(page).toHaveURL(/\/owner\/dashboard$/);

    await page.goto("/register-owner");
    await expect(page).toHaveURL(/\/owner\/dashboard$/);
  });
});
