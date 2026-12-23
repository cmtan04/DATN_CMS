import { expect, test } from "@playwright/test";
import { admin, open, owner, pageOf, press, refuse } from "./helpers/mock-api";

test.use({ actionTimeout: 10_000 });

const channel = { configured: true, balance: 9_000_000, accountNumberMasked: "****1111" };
const at = "2026-12-20T03:00:00.000Z";
const payout = {
  id: 9,
  bookingCode: "SHB-09",
  ownerId: 2,
  ownerName: "Chủ B",
  ownerEmail: null,
  source: "CANCELLATION",
  ownerReportedNoShowCount: 0,
  ownerFinishedCount: 0,
  amount: 500_000,
  status: "PENDING",
  hasBankAccount: true,
  bankAccountChangedAt: at,
  bankName: "Vietcombank",
  accountNumberMasked: "****3344",
  accountHolder: "CHU B",
  automatic: false,
  fingerprint: "fp-1",
  transferError: null,
  claimVersion: 0,
  claimedBy: null as number | null,
  claimedAt: null,
  bankAccountChangedSinceClaim: false,
  transferReference: null as string | null,
  paidAt: null as string | null,
  createdAt: at,
  bank: null as object | null,
  history: [] as object[],
};
const transfer = {
  id: 70,
  attempt: 1,
  referenceId: "OP-9-1",
  status: "SENDING",
  amount: 500_000,
  bankName: "Vietcombank",
  accountNumberMasked: "****3344",
  accountHolder: "CHU B",
  gatewayId: null,
  bankReference: null,
  recipientName: null,
  needsResolution: false,
  errorMessage: null,
  approvedBy: 1,
  resolvedBy: null,
  resolveNote: null,
  createdAt: at,
  completedAt: null,
};

/** One payout behind the API, changed by the handlers of a test. */
const payoutApi = (state: { row: typeof payout; transfers: object[] }) => ({
  "GET /admin/transfers/balance": () => channel,
  "GET /admin/payouts": () => pageOf([state.row]),
  "GET /admin/payouts/9": () => state.row,
  "GET /admin/payouts/9/transfers": () => state.transfers,
});

test("an approved payout is followed until it is paid", async ({ page }) => {
  const state = { row: payout, transfers: [] as object[] };
  let approved: unknown;
  await open(page, admin, "/admin/payouts", {
    ...payoutApi(state),
    "POST /admin/payouts/9/approve": (request) => {
      approved = request.postDataJSON();
      state.row = { ...payout, status: "PROCESSING", automatic: true };
      state.transfers = [transfer];
      setTimeout(() => {
        state.row = { ...payout, status: "PAID", transferReference: "FT1", paidAt: at };
      }, 3_000);
      return { id: 9, status: "PROCESSING" };
    },
  });
  await press(page, "Xem");
  await press(page, "Duyệt chuyển tự động");
  await press(page, "Duyệt và chuyển tiền");
  await expect(page.locator("tr.ant-table-row")).toContainText("Đang chuyển tự động");
  await expect(page.locator("tr.ant-table-row")).toContainText("Đã chi", {
    timeout: 20_000,
  });
  expect(approved).toEqual({ fingerprint: "fp-1" });
});

test("a lost answer is not taken for a failure", async ({ page }) => {
  const state = { row: payout, transfers: [] as object[] };
  let approvals = 0;
  await open(page, admin, "/admin/payouts", {
    ...payoutApi(state),
    "POST /admin/payouts/9/approve": () => {
      approvals += 1;
      return refuse(504, "");
    },
  });
  await press(page, "Xem");
  await press(page, "Duyệt chuyển tự động");
  await press(page, "Duyệt và chuyển tiền");
  await expect(page.getByText(/Thao tác trước chưa rõ kết quả/)).toBeVisible();
  // Closing the window does not forget it.
  await page.getByRole("dialog").getByRole("button", { name: "Đóng", exact: true }).click();
  await press(page, "Xem");
  await expect(page.getByText(/Thao tác trước chưa rõ kết quả/)).toBeVisible();
  expect(approvals).toBe(1);
});

test("a payout is claimed, and its reference stays correctable", async ({ page }) => {
  const state = { row: payout, transfers: [] as object[] };
  const sent: unknown[] = [];
  await open(page, admin, "/admin/payouts?status=PENDING", {
    ...payoutApi(state),
    "POST /admin/payouts/9/claim": () => {
      state.row = {
        ...payout,
        status: "PROCESSING",
        claimedBy: 1,
        claimVersion: 1,
        bank: {
          bankBin: "970436",
          bankName: "Vietcombank",
          accountNumber: "0011223344",
          accountHolder: "CHU B",
        },
      };
      return state.row;
    },
    "POST /admin/payouts/9/confirm": (request) => {
      sent.push(request.postDataJSON());
      if (sent.length === 1) return refuse(409, "Mã giao dịch đã được dùng");
      state.row = { ...payout, status: "PAID" };
      return state.row;
    },
  });
  await press(page, "Xem");
  await expect(page.getByText("0011223344")).toHaveCount(0);
  await press(page, "Nhận chuyển tay");
  await expect(page.getByText("0011223344")).toBeVisible();
  const reference = page.getByLabel("Mã giao dịch ngân hàng");
  await reference.fill("FT-OLD");
  await press(page, "Ghi nhận đã chuyển");
  await press(page, "Đã chuyển đủ");
  await expect(page.getByText("Mã giao dịch đã được dùng")).toBeVisible();
  await expect(reference).toHaveValue("FT-OLD");
  await reference.fill("FT-NEW");
  await press(page, "Ghi nhận đã chuyển");
  await page.getByRole("button", { name: "Đã chuyển đủ" }).last().click();
  await expect(page.getByText("Đã ghi nhận chi trả.")).toBeVisible();
  expect(sent[1]).toEqual({ claimVersion: 1, transferReference: "FT-NEW" });
});

test("only the list on screen is approved, and a changed one is shown again", async ({ page }) => {
  const batch = (ids: number[], fingerprint: string) => ({
    ids,
    fingerprint,
    count: ids.length,
    totalAmount: ids.length * 100_000,
    balance: 9_000_000,
    configured: true,
    remaining: 0,
    items: ids.map((id) => ({
      id,
      amount: 100_000,
      bankName: "Vietcombank",
      accountNumberMasked: "****3344",
      accountHolder: "CHU B",
    })),
    skipped: [{ id: 12, reason: "NO_SHOW_REVIEW" }],
  });
  let current = batch([9, 10], "one");
  const sent: unknown[] = [];
  await open(page, admin, "/admin/payouts", {
    ...payoutApi({ row: payout, transfers: [] }),
    "GET /admin/payouts/approval-preview": () => current,
    "POST /admin/payouts/approve-all": (request) => {
      sent.push(request.postDataJSON());
      if (sent.length > 1) return { approved: 1, totalAmount: 100_000 };
      current = batch([9], "two");
      return refuse(409, "Danh sách đã thay đổi");
    },
  });
  await press(page, "Duyệt tất cả");
  await expect(page.getByText(/#12: Khách không đến/)).toBeVisible();
  await page.getByRole("button", { name: /^Duyệt 2 khoản/ }).click();
  await expect(page.getByText("Danh sách đã được tải lại. Hãy xem lại trước khi duyệt.")).toBeVisible();
  await page.getByRole("button", { name: /Duyệt 1 khoản/ }).click();
  await expect(page.getByText(/Đã duyệt 1 khoản/)).toBeVisible();
  expect(sent).toEqual([
    { ids: [9, 10], fingerprint: "one" },
    { ids: [9], fingerprint: "two" },
  ]);
});

test("an alert leads to the transfer that needs a decision", async ({ page }) => {
  const state = {
    row: { ...payout, status: "PROCESSING", automatic: true, claimedBy: 1 },
    transfers: [{ ...transfer, needsResolution: true }] as object[],
  };
  let resolution: unknown;
  await open(page, admin, "/admin/dashboard", {
    ...payoutApi(state),
    "GET /notifications/me": () => ({
      items: [
        {
          id: 1,
          type: "TRANSFER_ALERT",
          title: "Lệnh chuyển tiền chưa rõ kết quả",
          message: "Khoản chi cho chủ cơ sở #9, mã lệnh OP-9-1.",
          isRead: true,
          userId: 1,
          createdAt: at,
          updatedAt: at,
        },
      ],
      unreadCount: 0,
    }),
    "POST /admin/transfers/70/resolve": (request) => {
      resolution = request.postDataJSON();
      state.row = { ...payout, status: "PAID" };
      return { id: 70, status: "SUCCEEDED" };
    },
  });
  await page.getByRole("button", { name: "Thông báo" }).first().click();
  await page.locator(".cms-notification-list__item").click();
  await expect(page).toHaveURL(/\/admin\/payouts$/);
  await press(page, "Xem");
  await page.getByLabel("Tiền đã chuyển").check();
  await press(page, "Gửi kết luận");
  await expect(page.getByText("Vui lòng nhập mã giao dịch.")).toBeVisible();
  await page.getByLabel("Mã giao dịch của ngân hàng").fill("FT9");
  await page.getByLabel("Căn cứ kết luận").fill("Sao kê");
  await press(page, "Gửi kết luận");
  await press(page, "Xác nhận kết luận");
  await expect(page.locator("tr.ant-table-row")).toContainText("Đã chi");
  expect(resolution).toEqual({ outcome: "SENT", transferReference: "FT9", note: "Sao kê" });
});

test("an owner without an account sets one", async ({ page }) => {
  let account: object | null = null;
  const sent: unknown[] = [];
  await open(page, owner, "/owner/payouts?status=FAILED", {
    "GET /owner/bank-account": () => account,
    "GET /banks": () => [
      { bin: "970436", name: "Vietcombank" },
      { bin: "970407", name: "Techcombank" },
    ],
    "GET /owner/payouts": (_, url) => {
      expect(url.searchParams.has("status")).toBe(false);
      return pageOf([], {
        summary: { pendingAmount: 500_000, processingAmount: 0, paidAmount: 0 },
      });
    },
    "PUT /owner/bank-account": (request) => {
      sent.push(request.postDataJSON());
      if (sent.length === 1) return refuse(403, "Mật khẩu hiện tại không đúng");
      account = {
        bankBin: "970407",
        bankName: "Techcombank",
        accountNumberMasked: "****6677",
        accountHolder: "CHU B",
        changedAt: at,
      };
      return { ...account, processingPayouts: 1 };
    },
  });
  await expect(page.getByText("500.000")).toBeVisible();
  await press(page, "Khai tài khoản");
  await page.getByLabel("Ngân hàng", { exact: true }).click();
  await page.keyboard.type("Techcom");
  await page.keyboard.press("Enter");
  await page.getByLabel("Số tài khoản").fill("5555666677");
  await page.getByLabel("Tên chủ tài khoản").fill("chu b");
  await page.getByLabel("Mật khẩu hiện tại").fill("sai");
  await press(page, "Lưu tài khoản");
  await expect(page.getByText("Mật khẩu hiện tại không đúng")).toBeVisible();
  await expect(page.getByLabel("Mật khẩu hiện tại")).toHaveValue("");
  await page.getByLabel("Mật khẩu hiện tại").fill("dung");
  await press(page, "Lưu tài khoản");
  await expect(page.getByText("1 khoản vẫn đi theo tài khoản cũ").last()).toBeVisible();
  await press(page, "Đã hiểu");
  await expect(page.getByText("Techcombank ****6677")).toBeVisible();
  expect(sent[1]).toEqual({
    bankBin: "970407",
    accountNumber: "5555666677",
    accountHolder: "CHU B",
    currentPassword: "dung",
  });
});
