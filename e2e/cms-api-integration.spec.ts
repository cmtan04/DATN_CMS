import { expect, test, type Page } from "@playwright/test";
import { admin, open, owner, pageOf, refuse } from "./helpers/mock-api";

const pick = async (page: Page, select: string, option: string) => {
  await page.locator(".ant-select").filter({ hasText: select }).click();
  await page.locator(".ant-select-item-option").filter({ hasText: option }).click();
};

const refund = {
  id: 9,
  bookingCode: "SHB-09",
  locationName: "Nhà A",
  userId: 5,
  userFullName: "Lê Khách",
  userEmail: null,
  totalAmount: 1_000_000,
  refundAmount: 500_000,
  cancellationFee: 500_000,
  refundPercentage: 50,
  bankName: "Vietcombank",
  accountNumber: "0011223344",
  accountHolder: "LE KHACH",
  reason: "Đổi lịch",
  status: "PENDING",
  adminNote: null,
  manualBy: null as number | null,
  transferReference: null,
  transferError: null,
  cancelledAt: "2026-12-20T03:00:00.000Z",
  checkInAt: "2026-12-25T07:00:00.000Z",
  processedAt: null,
  createdAt: "2026-12-20T03:00:00.000Z",
  updatedAt: "2026-12-20T03:00:00.000Z",
};

test("a refund that leaves the filtered list is paid in the same window", async ({ page }) => {
  let current = { ...refund };
  let refusals = 1;
  const queries: string[] = [];
  let completed: unknown;

  await open(page, admin, "/admin/refunds?status=PENDING", {
    "GET /admin/refunds": (_, url) => {
      queries.push(url.search);
      const status = url.searchParams.get("status");
      return pageOf(!status || status === current.status ? [current] : []);
    },
    "POST /admin/refunds/9/manual-claim": () => {
      // The guest corrected the account after the list was loaded.
      current = {
        ...current,
        status: "MANUAL",
        manualBy: 1,
        accountNumber: "9988776655",
        updatedAt: "2026-12-21T03:00:00.000Z",
      };
      return current;
    },
    "PATCH /admin/refunds/9": (request) => {
      if (refusals-- > 0) return refuse(409, "Mã giao dịch đã được dùng");
      completed = request.postDataJSON();
      current = { ...current, status: "COMPLETED", updatedAt: "2026-12-22T03:00:00.000Z" };
      return current;
    },
  });

  await page.getByRole("button", { name: "Xem" }).click();
  await page.getByRole("button", { name: "Nhận chuyển tay" }).click();
  const dialog = page.getByRole("dialog").first();
  await expect(dialog.getByText("9988776655")).toBeVisible();
  await expect(dialog.getByText("0011223344")).toHaveCount(0);
  await expect(page.getByText("Không có dữ liệu phù hợp.")).toBeAttached();

  const reference = page.getByLabel("Mã giao dịch ngân hàng");
  await reference.fill("FT-OLD");
  await page.getByRole("button", { name: "Ghi nhận đã chuyển" }).click();
  await page.getByRole("button", { name: "Đã chuyển đủ" }).click();
  await expect(page.getByText("Mã giao dịch đã được dùng")).toBeVisible();

  // The money is gone already: the reference must stay correctable.
  await expect(reference).toHaveValue("FT-OLD");
  await reference.fill("FT-NEW");
  await page.getByRole("button", { name: "Ghi nhận đã chuyển" }).click();
  await page.getByRole("button", { name: "Đã chuyển đủ" }).click();
  await expect(page.getByText("Đã ghi nhận hoàn tiền.")).toBeVisible();
  await expect(reference).toHaveCount(0);
  expect(completed).toEqual({ status: "COMPLETED", transferReference: "FT-NEW" });
  expect(queries[0]).toBe("?page=1&limit=10&status=PENDING&sortBy=date&sortOrder=DESC");
});

test("a refund taken by someone else is locked until it is opened again", async ({ page }) => {
  let taken = false;
  await open(page, admin, "/admin/refunds?status=PENDING", {
    "GET /admin/refunds": () => pageOf(taken ? [] : [refund]),
    "POST /admin/refunds/9/manual-claim": () => {
      taken = true;
      return refuse(409, "Đã có người khác xử lý");
    },
  });
  await page.getByRole("button", { name: "Xem" }).click();
  await page.getByRole("button", { name: "Nhận chuyển tay" }).click();
  await expect(page.getByText("Đã có người khác xử lý")).toBeVisible();
  await expect(page.getByText(/Yêu cầu đã thay đổi/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Nhận chuyển tay" })).toBeDisabled();
});

test("refund search, filter, sort and paging are left to the API", async ({ page }) => {
  let last = new URLSearchParams();
  await open(page, admin, "/admin/refunds", {
    "GET /admin/refunds": (_, url) => {
      last = url.searchParams;
      return {
        data: [refund],
        meta: { page: Number(last.get("page")), limit: 10, total: 25, totalPages: 3 },
      };
    },
  });
  await expect(page.getByText("SHB-09")).toBeVisible();
  await page.getByTitle("3", { exact: true }).click();
  await expect.poll(() => last.get("page")).toBe("3");

  await pick(page, "Trạng thái", "Đang chuyển tay");
  await expect.poll(() => last.get("status")).toBe("MANUAL");
  expect(last.get("page")).toBe("1");

  await pick(page, "Ngày yêu cầu: Mới nhất", "Số tiền: Thấp nhất");
  await expect.poll(() => `${last.get("sortBy")} ${last.get("sortOrder")}`).toBe("amount ASC");

  await page.getByPlaceholder(/Tìm mã đơn/).fill("vietcom");
  await page.keyboard.press("Enter");
  await expect.poll(() => last.get("search")).toBe("vietcom");
});

const question = {
  id: 7,
  locationId: 3,
  locationName: "Nhà A",
  content: "Phòng có bếp không?",
  answer: null as string | null,
  answeredAt: null as string | null,
  createdAt: "2026-12-22T03:00:00.000Z",
  isHidden: false,
  asker: { fullName: "Lê Khách", avatarUrl: null },
};

test("an owner opens a question from its notification and answers it", async ({ page }) => {
  let current = { ...question };
  let waiting = 2;
  const sent: unknown[] = [];
  await open(page, owner, "/owner/dashboard", {
    "GET /notifications/me": () => ({
      items: [
        {
          id: 4,
          type: "QUESTION_CREATED",
          title: "Có câu hỏi mới",
          message: "Về Nhà A",
          isRead: false,
          userId: 2,
          createdAt: question.createdAt,
          updatedAt: question.createdAt,
        },
      ],
      unreadCount: 1,
    }),
    "PATCH /notifications/4/read": () => ({
      id: 4,
      type: "QUESTION_CREATED",
      title: "Có câu hỏi mới",
      message: "Về Nhà A",
      isRead: true,
      userId: 2,
      createdAt: question.createdAt,
      updatedAt: question.createdAt,
    }),
    "GET /owner/questions": (_, url) => {
      const answered = url.searchParams.get("answered");
      const show = answered === null || answered === String(Boolean(current.answeredAt));
      return pageOf(show ? [current] : [], { unansweredCount: waiting });
    },
    "PATCH /owner/questions/7/answer": (request) => {
      const { answer } = request.postDataJSON() as { answer: string };
      sent.push(answer);
      if (/\d{9}/.test(answer)) return refuse(400, "Không được chứa số điện thoại");
      current = { ...current, answer, answeredAt: "2026-12-23T03:00:00.000Z" };
      waiting = 1;
      return current;
    },
  });

  await page.getByRole("button", { name: "Thông báo" }).first().click();
  await page.getByRole("button", { name: /Có câu hỏi mới/ }).click();
  await expect(page).toHaveURL(/\/owner\/questions$/);
  await expect(page.getByText("2 câu chờ trả lời")).toBeVisible();

  const box = page.getByLabel("Câu trả lời");
  await box.fill("Gọi 0912345678");
  await page.getByRole("button", { name: /(^| )Trả lời$/ }).click();
  await expect(page.getByText("Không được chứa số điện thoại")).toBeVisible();
  await expect(box).toHaveValue("Gọi 0912345678");

  await box.fill("Có bếp từ ạ");
  await page.getByRole("button", { name: /(^| )Trả lời$/ }).click();
  await expect(page.getByText("Không có câu hỏi nào chờ trả lời.")).toBeVisible();
  await expect(page.getByText("1 câu chờ trả lời")).toBeVisible();

  await page.getByText("Đã trả lời", { exact: true }).click();
  await expect(page.getByText("Có bếp từ ạ")).toBeVisible();
  expect(sent).toEqual(["Gọi 0912345678", "Có bếp từ ạ"]);
});

test("an admin hides a question after confirming, and shows it again", async ({ page }) => {
  let hidden = false;
  let limit: string | null = null;
  await open(page, admin, "/admin/questions?limit=100", {
    "GET /admin/location-questions": (_, url) => {
      limit = url.searchParams.get("limit");
      return pageOf([{ ...question, isHidden: hidden }]);
    },
    "PATCH /admin/location-questions/7/visibility": (request) => {
      hidden = (request.postDataJSON() as { isHidden: boolean }).isHidden;
      return { ...question, isHidden: hidden };
    },
  });
  await page.getByRole("button", { name: "Ẩn", exact: true }).click();
  expect(hidden).toBe(false);
  await page.getByRole("button", { name: "Ẩn câu hỏi" }).click();
  await expect(page.getByRole("cell", { name: "Đã ẩn" })).toBeVisible();
  await page.getByRole("button", { name: "Hiện lại" }).click();
  await expect(page.getByRole("cell", { name: "Đang hiện" })).toBeVisible();
  expect(limit).toBe("50");
});

test("each role only reaches its own question page", async ({ page }) => {
  await open(page, owner, "/admin/questions", {});
  await expect(page.getByText("Kiểm duyệt hỏi đáp")).toHaveCount(0);
  await expect(page).not.toHaveURL(/\/admin\/questions/);
});

const types = [
  { id: 1, name: "Villa", code: "VILLA", canHaveMultiRoom: true, isActive: true },
  { id: 2, name: "Homestay", code: "HOME", canHaveMultiRoom: true, isActive: false },
  { id: 3, name: "Lều trại", code: "TENT", canHaveMultiRoom: true, isActive: false },
];
const location = {
  id: 3,
  name: "Nhà A",
  description: null,
  price: 500000,
  priceUnit: "VND/đêm",
  nightlyPrice: 500000,
  hourlyPrice: null,
  minHours: 1,
  bufferMinutes: 0,
  area: 30,
  maxGuestCount: 4,
  averageRating: 0,
  quantity: 1,
  isActive: true,
  isLocked: false,
  createdAt: "2026-12-01T03:00:00.000Z",
  address: { id: 1, fullAddress: "1 Phố A", province: "Hà Nội", district: "Tây Hồ", country: "Việt Nam", region: "", lat: 21, lng: 105 },
  type: { id: 2, name: "Homestay", code: "HOME" },
  thumbnailMedia: null,
};

for (const [role, user, api] of [
  ["admin", admin, "/admin/locations"],
  ["owner", owner, "/owner/location"],
] as const) {
  test(`${role} filters locations by the statuses the API knows`, async ({ page }) => {
    let status: string | null = null;
    await open(page, user, `/${role}/locations`, {
      "GET /locations/location-types": () => types,
      [`GET ${api}`]: (_, url) => {
        status = url.searchParams.get("status");
        return pageOf([location]);
      },
    });
    await expect(page.getByText("Nhà A")).toBeVisible();
    await page.locator(".ant-select").filter({ hasText: "Trạng thái" }).click();
    await expect(page.locator(".ant-select-item-option")).toHaveText([
      "Đang hoạt động",
      "Tạm ngưng",
      "Bị khóa",
    ]);
    await page.locator(".ant-select-item-option").filter({ hasText: "Bị khóa" }).click();
    await expect.poll(() => status).toBe("locked");
  });
}

test("the location form offers active types and services only", async ({ page }) => {
  await open(page, owner, "/owner/locations", {
    "GET /locations/location-types": () => types,
    "GET /services": () => [
      { id: 1, name: "Wi-Fi", isActive: true },
      { id: 2, name: "Bồn tắm", isActive: false },
    ],
    "GET /owner/location": () => pageOf([location]),
    "GET /owner/location/3": () => ({ media: [], services: [] }),
  });
  const typeOptions = async () => {
    await page.getByLabel("Loại địa điểm").click();
    const options = page.locator(
      ".ant-select-dropdown:not(.ant-select-dropdown-hidden) .ant-select-item-option",
    );
    await expect(options.first()).toBeVisible();
    return options.allTextContents();
  };

  await page.getByRole("row", { name: /Nhà A/ }).locator("button:has(.anticon-edit)").click();
  expect(await typeOptions()).toEqual(["Villa", "Homestay (đã ngừng)"]);
  await page.keyboard.press("Escape");
  await page.locator(".ant-steps-item").filter({ hasText: "Ảnh và dịch vụ" }).click();
  await page.getByLabel("Chọn dịch vụ").fill("Bồn tắm");
  await expect(page.getByText("Không có dịch vụ phù hợp")).toBeVisible();
  await expect(page.getByText(/Tạo mới/)).toHaveCount(0);
  await page.getByLabel("Chọn dịch vụ").fill("wi");
  await expect(page.locator(".ant-select-item-option").filter({ hasText: "Wi-Fi" })).toBeVisible();
});

test("editing a location adds an image and keeps what is saved", async ({ page }) => {
  let sent: Record<string, unknown> | undefined;
  await open(page, owner, "/owner/locations", {
    "GET /locations/location-types": () => types,
    "GET /services": () => [{ id: 1, name: "Wi-Fi", isActive: true }],
    "GET /owner/location": () => pageOf([location]),
    "GET /owner/location/3": () => ({
      media: [{ id: 9, type: "IMAGE", url: "https://img.test/old.jpg", displayOrder: 1 }],
      services: [{ serviceId: 1, name: "Wi-Fi", isFree: true, isActive: true }],
    }),
    "POST /upload/signature": () => ({
      uploadUrl: "https://upload.test/image",
      allowedMimeTypes: ["image/png"],
      maxFileSize: 1_000_000,
    }),
    "POST /image": () => ({ secure_url: "https://img.test/new.png" }),
    "PATCH /owner/location/3": (request) => {
      sent = request.postDataJSON();
      return {};
    },
  });
  await page.getByRole("row", { name: /Nhà A/ }).locator("button:has(.anticon-edit)").click();
  await expect(page.getByLabel("Số khách tối đa")).toHaveValue("4");
  await page.getByLabel("Số khách tối đa").fill("6");
  await page.locator(".ant-steps-item").filter({ hasText: "Ảnh và dịch vụ" }).click();
  await expect(page.locator(".create-location-modal__service-name")).toHaveText("Wi-Fi");
  await page.locator('input[type="file"]').setInputFiles({
    name: "new.png",
    mimeType: "image/png",
    buffer: Buffer.from("png"),
  });
  await page.getByRole("button", { name: "Lưu thay đổi" }).click();
  await expect(page.getByText("Đã cập nhật thông tin địa điểm.")).toBeVisible();
  expect(sent).toMatchObject({
    maxGuestCount: 6,
    media: [
      { type: "image", url: "https://img.test/old.jpg", displayOrder: 1 },
      { type: "image", url: "https://img.test/new.png", displayOrder: 2 },
    ],
  });
  expect(sent).not.toHaveProperty("services");
});

test("users show their real role and sort by join date", async ({ page }) => {
  let sortOrder: string | null = null;
  const user = (id: number, userRole: number, fullName: string) => ({
    id,
    email: `u${id}@example.test`,
    userRole,
    status: 0,
    createdAt: "2026-12-01T03:00:00.000Z",
    profile: { fullName },
  });
  await open(page, admin, "/admin/users", {
    "GET /admin/users": (_, url) => {
      sortOrder = url.searchParams.get("sortOrder");
      return pageOf([user(1, 0, "An"), user(2, 1, "Bình"), user(3, 2, "Chi")]);
    },
  });
  await expect(page.getByRole("row", { name: /An/ }).first()).toContainText("Quản trị viên");
  await expect(page.getByRole("row", { name: /Bình/ })).toContainText("Chủ cơ sở");
  await expect(page.getByRole("row", { name: /Chi/ })).toContainText("Khách hàng");
  expect(sortOrder).toBe("DESC");
  await pick(page, "Ngày tham gia: Mới nhất", "Ngày tham gia: Cũ nhất");
  await expect.poll(() => sortOrder).toBe("ASC");
});

test("a location type code stops at 15 characters", async ({ page }) => {
  await open(page, admin, "/admin/categories", {
    "GET /locations/location-types": () => types,
    "GET /services": () => [],
    "POST /admin/location-types": () => refuse(409, "Mã loại hình đã tồn tại"),
  });
  await page.getByRole("button", { name: /Thêm loại hình/ }).click();
  await page.getByLabel("Tên hiển thị").fill("Khu cắm trại");
  await page.getByLabel("Mã loại hình").pressSequentially("ABCDEFGHIJKLMNOPQRST");
  await expect(page.getByLabel("Mã loại hình")).toHaveValue("ABCDEFGHIJKLMNO");
  await page.getByRole("dialog").getByRole("button", { name: "Lưu" }).click();
  await expect(page.getByText("Mã loại hình đã tồn tại")).toBeVisible();
  await expect(page.getByLabel("Tên hiển thị")).toHaveValue("Khu cắm trại");
});

test("owner bookings and customers explain a contact that is not open", async ({ page }) => {
  const later = new Date(Date.now() + 2 * 86_400_000).toISOString();
  const booking = (id: number, guest: object, contactOpensAt: string | null) => ({
    id,
    bookingCode: `BK-${id}`,
    bookingType: "NIGHTLY",
    locationId: 3,
    locationName: "Nhà A",
    guest: { id: id + 10, fullName: `Khách số ${id}`, email: null, phoneNumber: null, ...guest },
    startDate: later,
    endDate: later,
    startTime: null,
    endTime: null,
    roomNumber: 1,
    status: 2,
    totalAmount: 100000,
    createdAt: "2026-12-01T03:00:00.000Z",
    contactOpensAt,
  });
  await open(page, owner, "/owner/bookings", {
    "GET /owner/bookings": () =>
      pageOf([
        booking(1, { phoneNumber: "0912000111", email: "k1@example.test" }, "2026-12-01T03:00:00.000Z"),
        booking(2, {}, later),
        booking(3, {}, null),
      ]),
    "GET /owner/customers": () =>
      pageOf([
        {
          id: 12,
          fullName: "Khách số 2",
          email: null,
          phoneNumber: null,
          avatarUrl: null,
          status: 0,
          bookingCount: 1,
          totalAmount: 100000,
          lastBookingAt: "2026-12-01T03:00:00.000Z",
        },
      ]),
  });
  await expect(page.getByRole("row", { name: /BK-1/ })).toContainText("0912000111 · k1@example.test");
  await expect(page.getByRole("row", { name: /BK-2/ })).toContainText(/Liên hệ mở lúc \d{2}:\d{2}/);
  await expect(page.getByRole("row", { name: /BK-3/ })).not.toContainText("Liên hệ");

  await page.goto("/owner/customers");
  await expect(page.getByPlaceholder("Tìm kiếm khách hàng theo tên...")).toBeVisible();
  await page.getByText("Chưa mở").hover();
  await expect(page.getByText(/chỉ hiện khi đơn sắp tới giờ nhận phòng/)).toBeVisible();
});
