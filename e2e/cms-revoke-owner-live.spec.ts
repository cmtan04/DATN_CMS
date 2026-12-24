import { expect, test } from "@playwright/test";
import { LiveBackend, signInAs } from "./helpers/live-backend";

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
  fixture = await live.start("./cms-revoke-owner-live-backend.cjs");
});
test.afterAll(() => live.stop());

test("an owner with bookings stays, then loses the role once they are done", async ({ browser }) => {
  const signIn = async (who: "admin" | "owner") => {
    const page = await (await browser.newContext()).newPage();
    await signInAs(page, fixture[who].email, fixture.password, `/${who}`);
    return page;
  };
  const admin = await signIn("admin");
  const owner = await signIn("owner");
  const ownerId = fixture.owner.id;

  await admin.goto("/admin/owners");
  const row = admin.getByRole("row", { name: new RegExp(fixture.owner.email) });
  const startedAt = Date.now();
  await row.getByLabel("Gỡ vai trò").click();
  const dialog = admin.getByRole("dialog", { name: "Gỡ vai trò chủ phòng" });
  await expect(dialog.getByText("2 đơn chưa kết thúc")).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Gỡ vai trò" })).toHaveCount(0);

  const setBookings = (from: number, to: number) =>
    live.sql(
      "UPDATE tb_booking SET status = ? WHERE status = ? AND locationId IN (SELECT id FROM tb_location WHERE ownerId = ?)",
      [to, from, ownerId],
    );
  await setBookings(2, 4);
  await dialog.getByRole("button", { name: "Kiểm tra lại" }).click();
  await expect(dialog.getByText("1 địa điểm đang bật sẽ bị ẩn.")).toBeVisible();

  // Bookings come back between the preview and the confirmation.
  await setBookings(4, 2);
  await dialog.getByLabel("Lý do").fill("Cung cấp thông tin sai");
  await dialog.getByRole("button", { name: "Gỡ vai trò" }).click();
  await expect(
    admin.getByText("Chưa thể gỡ vai trò: còn 2 đơn chưa kết thúc."),
  ).toBeVisible();
  await expect(dialog.getByRole("link", { name: "Xem đơn" })).toBeVisible();
  expect((await live.sql("SELECT userRole FROM tb_user_default WHERE id = ?", [ownerId]))[0]).toEqual({
    userRole: 1,
  });

  await setBookings(2, 4);
  await dialog.getByRole("button", { name: "Kiểm tra lại" }).click();
  await dialog.getByLabel("Lý do").fill("Cung cấp thông tin sai");
  await dialog.getByRole("button", { name: "Gỡ vai trò" }).click();
  await expect(admin.getByText("Đã gỡ vai trò chủ phòng. Đã ẩn 1 địa điểm.")).toBeVisible();
  await expect(row).toHaveCount(0);
  expect(Date.now() - startedAt).toBeLessThan(60_000);

  expect(
    (await live.sql("SELECT userRole, ownerRequestStatus FROM tb_user_default WHERE id = ?", [ownerId]))[0],
  ).toEqual({ userRole: 2, ownerRequestStatus: 0 });
  expect(
    await live.sql("SELECT id FROM tb_location WHERE ownerId = ? AND isActive = 1", [ownerId]),
  ).toEqual([]);
  expect(
    await live.sql("SELECT status, rejectReason FROM tb_owner_application WHERE userId = ?", [ownerId]),
  ).toEqual([{ status: "REVOKED", rejectReason: "Cung cấp thông tin sai" }]);
  const told = await live.sql(
    "SELECT message FROM tb_notification WHERE userId = ? AND type = 'OWNER_APPLICATION_DECIDED'",
    [ownerId],
  );
  expect(told).toHaveLength(1);
  expect(told[0].message).toContain("Lý do: Cung cấp thông tin sai");

  // The session the owner had is over.
  await owner.goto("/owner/bookings");
  await expect(owner).toHaveURL(/\/login/);
});
