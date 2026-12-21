import type {
  AxiosAdapter,
  AxiosResponse,
  InternalAxiosRequestConfig,
} from "axios";
import { AxiosError } from "axios";
import { emitCmsMockSse } from "./mockConfig";

export interface CmsMockUser {
  id: number;
  email: string;
  fullName: string;
  phoneNumber: string;
  avatarUrl: string | null;
  userRole: 0 | 1;
  ownerId?: number;
  status: string;
}

export interface CmsMockRefund {
  id: number;
  bookingCode: string;
  customerName: string;
  locationName: string;
  amount: number;
  bankName: string;
  bankAccountNumber: string;
  bankAccountHolder: string;
  status: "PENDING" | "APPROVED" | "REJECTED" | "COMPLETED";
  reason: string;
  createdAt: string;
}

export interface CmsMockCategory {
  id: number;
  name: string;
  code: string;
  typeUnit: string;
  canHaveMultiRoom: boolean;
  isActive: boolean;
}

export interface CmsMockService {
  id: number;
  name: string;
  icon: string;
  isActive: boolean;
}

export interface CmsMockNotification {
  id: number;
  userId: number;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
  updatedAt: string;
}

const STORAGE_KEY = "stayhub-cms-mock-state-v1";

const ADMIN_USER: CmsMockUser = {
  id: 1,
  email: "admin@stayhub.vn",
  fullName: "Quản trị viên StayHub",
  phoneNumber: "0901000111",
  avatarUrl: null,
  userRole: 0,
  status: "ACTIVE",
};

const OWNER_USER: CmsMockUser = {
  id: 102,
  email: "owner@stayhub.vn",
  fullName: "Trần Quốc Bảo",
  phoneNumber: "0987654321",
  avatarUrl: null,
  userRole: 1,
  ownerId: 102,
  status: "ACTIVE",
};

interface CmsMockState {
  currentUser: CmsMockUser;
  notifications: CmsMockNotification[];
  categories: CmsMockCategory[];
  services: CmsMockService[];
  refunds: CmsMockRefund[];
  bookings: Array<Record<string, unknown>>;
  locations: Array<Record<string, unknown>>;
  owners: Array<Record<string, unknown>>;
  users: Array<Record<string, unknown>>;
  reviews: Array<Record<string, unknown>>;
}

const nowIso = () => new Date().toISOString();

const createInitialState = (): CmsMockState => ({
  currentUser: ADMIN_USER,
  notifications: [
    {
      id: 1,
      userId: 1,
      title: "Hồ sơ Chủ cơ sở mới chờ duyệt",
      message: "Lê Thu Hà vừa gửi hồ sơ đăng ký cơ sở Hội An Lantern Villa.",
      isRead: false,
      createdAt: "2026-12-21T07:45:00.000Z",
      updatedAt: "2026-12-21T07:45:00.000Z",
    },
    {
      id: 2,
      userId: 102,
      title: "Đơn đặt phòng mới đã xác nhận",
      message: "Đơn SHB-20261221-01 tại The Coastal Teal Suite đã thanh toán cọc VietQR.",
      isRead: false,
      createdAt: "2026-12-21T07:30:00.000Z",
      updatedAt: "2026-12-21T07:30:00.000Z",
    },
  ],
  categories: [
    { id: 1, name: "Khách sạn Boutique", code: "HOTEL", typeUnit: "phòng", canHaveMultiRoom: true, isActive: true },
    { id: 2, name: "Căn hộ Studio", code: "STUDIO", typeUnit: "căn", canHaveMultiRoom: true, isActive: true },
    { id: 3, name: "Villa nghỉ dưỡng", code: "VILLA", typeUnit: "căn", canHaveMultiRoom: false, isActive: true },
    { id: 4, name: "Homestay", code: "HOMESTAY", typeUnit: "phòng", canHaveMultiRoom: true, isActive: true },
    { id: 5, name: "Không gian làm việc", code: "WORKSPACE", typeUnit: "chỗ", canHaveMultiRoom: true, isActive: true },
  ],
  services: [
    { id: 1, name: "Wi-Fi tốc độ cao", icon: "wifi", isActive: true },
    { id: 2, name: "Điều hòa 2 chiều", icon: "snow", isActive: true },
    { id: 3, name: "Bãi đỗ xe miễn phí", icon: "car", isActive: true },
    { id: 4, name: "Hồ bơi vô cực", icon: "pool", isActive: true },
    { id: 5, name: "Tự nhận phòng 24/7", icon: "key", isActive: true },
  ],
  refunds: [
    {
      id: 1001,
      bookingCode: "SHB-20261219-09",
      customerName: "Phạm Gia Huy",
      locationName: "The Coastal Teal Suite — Hồ Tây",
      amount: 133500,
      bankName: "Vietcombank",
      bankAccountNumber: "0011004567890",
      bankAccountHolder: "PHAM GIA HUY",
      status: "PENDING",
      reason: "Khách hủy trước 48h — đủ điều kiện hoàn 100% cọc.",
      createdAt: "2026-12-19T14:20:00.000Z",
    },
    {
      id: 1002,
      bookingCode: "SHB-20261217-04",
      customerName: "Vũ Khánh Linh",
      locationName: "Sơn Trà Breeze Studio — Mỹ Khê",
      amount: 90000,
      bankName: "Techcombank",
      bankAccountNumber: "19034567890123",
      bankAccountHolder: "VU KHANH LINH",
      status: "COMPLETED",
      reason: "Thay đổi lịch trình công tác.",
      createdAt: "2026-12-17T09:05:00.000Z",
    },
  ],
  locations: [
    {
      id: 1,
      name: "The Coastal Teal Suite — Hồ Tây",
      ownerId: 102,
      ownerName: "Trần Quốc Bảo",
      price: 890000,
      hourlyPrice: 220000,
      nightlyPrice: 890000,
      status: "active",
      isActive: true,
      isLocked: false,
      area: 42,
      maxGuestCount: 3,
      quantity: 6,
      averageRating: 4.9,
      address: { fullAddress: "28 Quảng An, Tây Hồ, Hà Nội", province: "Hà Nội" },
      type: { id: 1, name: "Khách sạn Boutique", code: "HOTEL" },
      createdAt: "2026-11-01T08:00:00.000Z",
    },
    {
      id: 2,
      name: "Sơn Trà Breeze Studio — Mỹ Khê",
      ownerId: 102,
      ownerName: "Trần Quốc Bảo",
      price: 720000,
      hourlyPrice: 180000,
      nightlyPrice: 720000,
      status: "active",
      isActive: true,
      isLocked: false,
      area: 36,
      maxGuestCount: 2,
      quantity: 4,
      averageRating: 4.8,
      address: { fullAddress: "112 Võ Nguyên Giáp, Sơn Trà, Đà Nẵng", province: "Đà Nẵng" },
      type: { id: 2, name: "Căn hộ Studio", code: "STUDIO" },
      createdAt: "2026-11-05T08:00:00.000Z",
    },
    {
      id: 3,
      name: "Saigon Horizon Loft — Quận 1",
      ownerId: 102,
      ownerName: "Trần Quốc Bảo",
      price: 1150000,
      hourlyPrice: 280000,
      nightlyPrice: 1150000,
      status: "active",
      isActive: true,
      isLocked: false,
      area: 54,
      maxGuestCount: 4,
      quantity: 5,
      averageRating: 4.7,
      address: { fullAddress: "45 Lý Tự Trọng, Quận 1, TP. Hồ Chí Minh", province: "TP. Hồ Chí Minh" },
      type: { id: 2, name: "Căn hộ Studio", code: "STUDIO" },
      createdAt: "2026-11-08T08:00:00.000Z",
    },
  ],
  bookings: [
    {
      id: 501,
      bookingCode: "SHB-20261221-01",
      locationId: 1,
      locationName: "The Coastal Teal Suite — Hồ Tây",
      customerName: "Nguyễn Minh Anh",
      customerEmail: "customer@stayhub.vn",
      bookingType: "NIGHTLY",
      startDate: "2026-12-23",
      endDate: "2026-12-24",
      totalAmount: 890000,
      depositAmount: 133500,
      status: "CONFIRMED",
      paymentStatus: "PAID",
      createdAt: "2026-12-21T07:25:00.000Z",
    },
    {
      id: 502,
      bookingCode: "SHB-20261221-02",
      locationId: 2,
      locationName: "Sơn Trà Breeze Studio — Mỹ Khê",
      customerName: "Phạm Gia Huy",
      customerEmail: "huy@stayhub.vn",
      bookingType: "HOURLY",
      startDate: "2026-12-21",
      endDate: "2026-12-21",
      totalAmount: 540000,
      depositAmount: 81000,
      status: "CHECKED_IN",
      paymentStatus: "PAID",
      createdAt: "2026-12-21T06:00:00.000Z",
    },
  ],
  owners: [
    {
      userId: 102,
      fullName: "Trần Quốc Bảo",
      email: "owner@stayhub.vn",
      phoneNumber: "0987654321",
      businessName: "Coastal Teal Hospitality",
      businessAddress: "28 Quảng An, Tây Hồ, Hà Nội",
      status: "APPROVED",
      createdAt: "2026-10-12T08:00:00.000Z",
    },
    {
      userId: 201,
      fullName: "Lê Thu Hà",
      email: "ha.le@stayhub.vn",
      phoneNumber: "0905123987",
      businessName: "Hội An Lantern Villa",
      businessAddress: "18 Nguyễn Duy Hiệu, Hội An",
      status: "PENDING",
      createdAt: "2026-12-20T10:30:00.000Z",
    },
  ],
  users: [
    { id: 101, fullName: "Nguyễn Minh Anh", email: "customer@stayhub.vn", phoneNumber: "0912345678", userRole: 2, status: "ACTIVE", createdAt: "2026-10-01T08:00:00.000Z" },
    { id: 102, fullName: "Trần Quốc Bảo", email: "owner@stayhub.vn", phoneNumber: "0987654321", userRole: 1, status: "ACTIVE", createdAt: "2026-10-12T08:00:00.000Z" },
    { id: 201, fullName: "Lê Thu Hà", email: "ha.le@stayhub.vn", phoneNumber: "0905123987", userRole: 2, status: "ACTIVE", createdAt: "2026-12-01T08:00:00.000Z" },
  ],
  reviews: [
    {
      id: 1,
      locationId: 1,
      userFullName: "Nguyễn Minh Anh",
      rating: 5,
      comment: "Phòng sạch đẹp, view Hồ Tây tuyệt vời, check-in QR nhanh.",
      ownerReply: "Cảm ơn bạn đã ủng hộ StayHub!",
      isHidden: false,
      createdAt: "2026-12-10T10:00:00.000Z",
    },
  ],
});

const readState = (): CmsMockState => {
  if (typeof window === "undefined") return createInitialState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = createInitialState();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    return JSON.parse(raw) as CmsMockState;
  } catch {
    return createInitialState();
  }
};

const writeState = (state: CmsMockState) => {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
};

export const resetCmsMockState = () => {
  const initial = createInitialState();
  writeState(initial);
  return initial;
};

export const switchCmsMockRole = (role: "admin" | "owner") => {
  const state = readState();
  const target = role === "admin" ? ADMIN_USER : OWNER_USER;
  state.currentUser = target;
  writeState(state);
  if (typeof window !== "undefined") {
    window.localStorage.setItem("accessToken", `mock-cms-token-${target.id}`);
    window.localStorage.setItem("refreshToken", `mock-cms-refresh-${target.id}`);
    window.localStorage.setItem("cms_user_role", role);
  }
  return target;
};

export const pushCmsMockNotification = () => {
  const state = readState();
  const item: CmsMockNotification = {
    id: Date.now(),
    userId: state.currentUser.id,
    title: "Cập nhật vận hành (Mock SSE)",
    message: "Có yêu cầu đối soát hoàn tiền mới vừa được gửi lên CMS.",
    isRead: false,
    createdAt: nowIso(),
    updatedAt: nowIso(),
  };
  state.notifications = [item, ...state.notifications];
  writeState(state);
  emitCmsMockSse({ channel: "notification", data: item });
  return item;
};

const parseBody = (data: unknown): Record<string, unknown> => {
  if (!data) return {};
  if (typeof data === "string") {
    try {
      return JSON.parse(data) as Record<string, unknown>;
    } catch {
      return {};
    }
  }
  return data as Record<string, unknown>;
};

const getPath = (url?: string): string => {
  if (!url) return "/";
  const clean = url.replace(/^https?:\/\/[^/]+/, "").split("?")[0];
  return clean.startsWith("/") ? clean : `/${clean}`;
};

const makeResponse = <T>(
  config: InternalAxiosRequestConfig,
  data: T,
  status = 200,
): AxiosResponse<T> => ({
  data,
  status,
  statusText: "OK",
  headers: {},
  config,
});

const makeError = (
  config: InternalAxiosRequestConfig,
  status: number,
  message: string,
) =>
  new AxiosError(message, "ERR_BAD_REQUEST", config, undefined, {
    data: { message, statusCode: status },
    status,
    statusText: message,
    headers: {},
    config,
  });

export const cmsMockAdapter: AxiosAdapter = async (config) => {
  await new Promise((r) => setTimeout(r, 80));
  const method = (config.method || "get").toLowerCase();
  const path = getPath(config.url);
  const body = parseBody(config.data);
  const state = readState();

  // --- AUTH ---
  if (method === "post" && path === "/auth/sign-in") {
    const email = String(body.email || "").toLowerCase();
    const user = email.includes("owner") ? OWNER_USER : ADMIN_USER;
    state.currentUser = user;
    writeState(state);
    return makeResponse(config, {
      accessToken: `mock-cms-token-${user.id}`,
      refreshToken: `mock-cms-refresh-${user.id}`,
      user,
    });
  }
  if (method === "post" && path === "/auth/refresh-token") {
    return makeResponse(config, {
      accessToken: `mock-cms-token-${state.currentUser.id}`,
      refreshToken: `mock-cms-refresh-${state.currentUser.id}`,
    });
  }
  if (method === "post" && path === "/auth/logout") {
    return makeResponse(config, { message: "OK" });
  }
  if (method === "get" && path === "/users/me") {
    return makeResponse(config, state.currentUser);
  }
  if (method === "patch" && path === "/users/me") {
    state.currentUser = {
      ...state.currentUser,
      fullName: String(body.fullName ?? state.currentUser.fullName),
      phoneNumber: String(body.phoneNumber ?? state.currentUser.phoneNumber),
    };
    writeState(state);
    return makeResponse(config, state.currentUser);
  }
  if (method === "post" && path.startsWith("/otp/")) {
    return makeResponse(config, { message: "OTP demo: 123456", verified: true, resetToken: "mock-reset" });
  }
  if (method === "post" && (path === "/auth/owner-register" || path === "/auth/reset-password")) {
    return makeResponse(config, { message: "Thành công (Mock)." }, 201);
  }

  // --- NOTIFICATIONS ---
  if (method === "get" && path === "/notifications/me") {
    return makeResponse(config, state.notifications);
  }
  const readMatch = path.match(/^\/notifications\/(\d+)\/read$/);
  if (method === "patch" && readMatch) {
    const id = Number(readMatch[1]);
    state.notifications = state.notifications.map((n) =>
      n.id === id ? { ...n, isRead: true } : n,
    );
    writeState(state);
    return makeResponse(config, state.notifications.find((n) => n.id === id) ?? {});
  }

  // --- CATEGORIES & SERVICES (UC-10.2) ---
  if (method === "get" && path === "/locations/location-types") {
    return makeResponse(config, state.categories);
  }
  if (method === "post" && path === "/locations/location-types") {
    const item: CmsMockCategory = {
      id: Date.now(),
      name: String(body.name || "Loại hình mới"),
      code: String(body.code || "CUSTOM").toUpperCase(),
      typeUnit: String(body.typeUnit || "phòng"),
      canHaveMultiRoom: Boolean(body.canHaveMultiRoom ?? true),
      isActive: true,
    };
    state.categories = [item, ...state.categories];
    writeState(state);
    return makeResponse(config, item, 201);
  }
  const toggleCatMatch = path.match(/^\/locations\/location-types\/(\d+)$/);
  if (method === "patch" && toggleCatMatch) {
    const id = Number(toggleCatMatch[1]);
    state.categories = state.categories.map((c) =>
      c.id === id ? { ...c, ...body } : c,
    );
    writeState(state);
    return makeResponse(config, state.categories.find((c) => c.id === id));
  }
  if (method === "get" && path === "/services") {
    return makeResponse(config, state.services);
  }
  if (method === "post" && path === "/services") {
    const svc: CmsMockService = {
      id: Date.now(),
      name: String(body.name || "Tiện ích mới"),
      icon: String(body.icon || "star"),
      isActive: true,
    };
    state.services = [svc, ...state.services];
    writeState(state);
    return makeResponse(config, svc, 201);
  }
  const svcMatch = path.match(/^\/services\/(\d+)$/);
  if (method === "patch" && svcMatch) {
    const id = Number(svcMatch[1]);
    state.services = state.services.map((s) =>
      s.id === id ? { ...s, ...body } : s,
    );
    writeState(state);
    return makeResponse(config, state.services.find((s) => s.id === id));
  }

  // --- REFUNDS (UC-10.4) ---
  if (method === "get" && path === "/admin/refunds") {
    return makeResponse(config, { data: state.refunds, meta: { total: state.refunds.length } });
  }
  const refundMatch = path.match(/^\/admin\/refunds\/(\d+)$/);
  if (method === "patch" && refundMatch) {
    const id = Number(refundMatch[1]);
    state.refunds = state.refunds.map((r) =>
      r.id === id ? { ...r, status: (body.status as CmsMockRefund["status"]) || "COMPLETED" } : r,
    );
    writeState(state);
    return makeResponse(config, state.refunds.find((r) => r.id === id));
  }

  // --- QR CHECK-IN / CHECK-OUT (UC-05.2, UC-05.3) ---
  if (method === "post" && path === "/booking/check-in") {
    const code = String(body.bookingCode || body.qrToken || "");
    const target = state.bookings.find(
      (b) => String(b.bookingCode) === code || code.includes(String(b.bookingCode)),
    );
    if (!target) {
      throw makeError(config, 404, `Không tìm thấy đơn đặt phòng khớp mã: ${code}`);
    }
    target.status = "CHECKED_IN";
    writeState(state);
    return makeResponse(config, { message: "Check-in thành công!", booking: target });
  }
  if (method === "post" && path === "/booking/complete") {
    const code = String(body.bookingCode || "");
    const target = state.bookings.find((b) => String(b.bookingCode) === code);
    if (!target) {
      throw makeError(config, 404, `Không tìm thấy đơn đặt phòng: ${code}`);
    }
    target.status = "COMPLETED";
    writeState(state);
    return makeResponse(config, { message: "Check-out hoàn tất!", booking: target });
  }

  // --- LOCATIONS / OWNERS / REVIEWS / USERS ---
  if (method === "get" && (path === "/owner/location" || path === "/admin/locations" || path === "/locations")) {
    return makeResponse(config, {
      data: state.locations,
      meta: { page: 1, limit: 20, total: state.locations.length, totalPages: 1 },
    });
  }
  if (method === "get" && path === "/admin/owners") {
    return makeResponse(config, {
      data: state.owners,
      meta: { page: 1, limit: 20, total: state.owners.length, totalPages: 1 },
    });
  }
  const ownerStatusMatch = path.match(/^\/admin\/owners\/(\d+)\/status$/);
  if (method === "patch" && ownerStatusMatch) {
    const userId = Number(ownerStatusMatch[1]);
    state.owners = state.owners.map((o) =>
      Number(o.userId) === userId ? { ...o, status: String(body.status || "APPROVED") } : o,
    );
    writeState(state);
    return makeResponse(config, state.owners.find((o) => Number(o.userId) === userId));
  }
  if (method === "get" && path === "/admin/users") {
    return makeResponse(config, {
      data: state.users,
      meta: { page: 1, limit: 20, total: state.users.length, totalPages: 1 },
    });
  }
  if (method === "get" && path.startsWith("/location-reviews")) {
    return makeResponse(config, {
      items: state.reviews,
      data: state.reviews,
      total: state.reviews.length,
      averageRating: 4.9,
    });
  }
  if (method === "patch" && path.startsWith("/location-reviews/")) {
    return makeResponse(config, { ...state.reviews[0], ...body });
  }
  if (method === "get" && (path === "/owner/bookings" || path === "/admin/bookings")) {
    return makeResponse(config, {
      data: state.bookings,
      meta: { total: state.bookings.length },
    });
  }

  return makeResponse(config, { data: [], message: "OK (Mock)" });
};
