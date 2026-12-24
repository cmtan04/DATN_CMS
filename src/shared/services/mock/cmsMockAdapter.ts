import { AxiosError } from "axios";
import type {
  AxiosAdapter,
  AxiosResponse,
  InternalAxiosRequestConfig,
} from "axios";
import type { UnlockRequest } from "../../types";
import { emitCmsMockSse } from "./mockConfig";
import { CMS_MOCK_RECORDS_STORAGE_KEY } from "./cmsMockService";

export interface CmsMockUser {
  id: number;
  email: string;
  fullName: string;
  phoneNumber: string;
  avatarUrl: string | null;
  userRole: number;
  ownerId?: number;
  status: string;
}

export interface CmsMockRefund {
  id: number;
  bookingCode: string;
  userId: number;
  userFullName: string;
  userEmail: string | null;
  locationName: string;
  totalAmount: number;
  refundAmount: number;
  cancellationFee: number;
  refundPercentage: number;
  bankName: string;
  bankBin: string | null;
  accountNumber: string;
  accountHolder: string;
  reason: string;
  status:
    | "PENDING"
    | "PROCESSING"
    | "MANUAL"
    | "FAILED"
    | "NEEDS_BANK_INFO"
    | "COMPLETED"
    | "REJECTED"
    | "CANCELLED";
  adminNote: string | null;
  manualBy: number | null;
  transferReference: string | null;
  transferError: string | null;
  cancelledAt: string;
  checkInAt: string;
  processedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

interface CmsMockBankAccount {
  bankBin: string;
  accountNumber: string;
  accountHolder: string;
  changedAt: string;
}

interface CmsMockPayout {
  id: number;
  bookingCode: string;
  locationName: string;
  ownerId: number;
  ownerName: string;
  ownerEmail: string;
  source: "CANCELLATION" | "NO_SHOW";
  guestReplied?: boolean;
  ownerReportedNoShowCount: number;
  ownerFinishedCount: number;
  amount: number;
  status: "PENDING" | "PROCESSING" | "FAILED" | "PAID";
  transferError: string | null;
  claimVersion: number;
  claimedBy: number | null;
  claimedAt: string | null;
  /** The account copied when the transfer started. */
  account: CmsMockBankAccount | null;
  transferReference: string | null;
  paidAt: string | null;
  createdAt: string;
  history: Array<{
    action: "CLAIM" | "RELEASE" | "CONFIRM";
    claimVersion: number;
    adminId: number;
    adminName: string;
    at: string;
    bankName: string | null;
    accountNumberMasked: string | null;
    accountHolder: string | null;
    reason: string | null;
  }>;
}

type MockTransferSource = "refunds" | "payouts";

interface CmsMockTransfer {
  source: MockTransferSource;
  sourceId: number;
  id: number;
  attempt: number;
  referenceId: string;
  status: "QUEUED" | "SENDING" | "SENT" | "SUCCEEDED" | "FAILED";
  amount: number;
  bankName: string;
  accountNumberMasked: string;
  accountHolder: string;
  gatewayId: string | null;
  bankReference: string | null;
  recipientName: string | null;
  needsResolution: boolean;
  errorMessage: string | null;
  approvedBy: number;
  resolvedBy: number | null;
  resolveNote: string | null;
  createdAt: string;
  completedAt: string | null;
}

export interface CmsMockQuestion {
  id: number;
  locationId: number;
  locationName: string;
  content: string;
  answer: string | null;
  answeredAt: string | null;
  createdAt: string;
  isHidden: boolean;
  asker: { fullName: string; avatarUrl: null };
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
  type?: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
  updatedAt: string;
}

const STORAGE_KEY = "stayhub-cms-mock-state-v5";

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

interface CmsMockOwner {
  id: number;
  email: string;
  userRole: number;
  ownerRequestStatus: number; // 1 = pending, 2 = approved, 3 = rejected
  profile: {
    fullName: string;
    phoneNumber: string;
    avatarUrl?: string;
  };
  updatedAt: string;
}

interface CmsMockLocation {
  id: number;
  name: string;
  description: string | null;
  ownerId: number;
  price: number;
  priceUnit: string;
  hourlyPrice: number;
  nightlyPrice: number;
  minHours: number;
  bufferMinutes: number;
  area: number;
  quantity?: number;
  maxGuestCount?: number;
  media?: { type: string; url: string; displayOrder: number }[];
  services?: { serviceId: number; isFree: boolean; price?: number; priceUnit?: string; isActive?: boolean }[];
  lockReason?: string | null;
  lockedAt?: string | null;
  averageRating: number;
  status: string;
  isActive: boolean;
  isLocked: boolean;
  createdAt: string;
  address: {
    id: number;
    fullAddress: string;
    province: string;
    district: string;
    country: string;
    region: string;
    lat: number;
    lng: number;
  };
  type: {
    id: number;
    name: string;
    code: string;
  };
  thumbnailMedia: null;
}

interface CmsMockUnlockRequest extends UnlockRequest {
  locationId: number;
}

interface CmsMockAccountUnlockRequest extends UnlockRequest {
  userId: number;
}

interface CmsMockReview {
  id: number;
  locationId: number;
  bookingId: number;
  userId: number;
  userFullName: string;
  userAvatarUrl: string | null;
  rating: number;
  comment: string;
  ownerReply: string | null;
  isHidden: boolean;
  createdAt: string;
}

interface CmsMockState {
  currentUser: CmsMockUser;
  notifications: CmsMockNotification[];
  categories: CmsMockCategory[];
  services: CmsMockService[];
  refunds: CmsMockRefund[];
  bookings: Array<Record<string, unknown>>;
  locations: CmsMockLocation[];
  owners: CmsMockOwner[];
  users: Array<Record<string, unknown>>;
  reviews: CmsMockReview[];
  questions: CmsMockQuestion[];
  /** Missing in state saved before this existed. */
  unlockRequests?: CmsMockUnlockRequest[];
  accountUnlockRequests?: CmsMockAccountUnlockRequest[];
  payouts: CmsMockPayout[];
  transfers: CmsMockTransfer[];
  /** Bank account of each owner. */
  bankAccounts: Record<number, CmsMockBankAccount>;
}

const MOCK_BANKS = [
  { bin: "970436", name: "Vietcombank" },
  { bin: "970407", name: "Techcombank" },
  { bin: "970422", name: "MB Bank" },
  { bin: "970416", name: "ACB" },
  { bin: "970418", name: "BIDV" },
  { bin: "970432", name: "VPBank" },
];
const bankNameOf = (bin?: string | null) =>
  MOCK_BANKS.find((bank) => bank.bin === bin)?.name ?? null;
const maskAccount = (value: string) => `****${value.slice(-4)}`;
/** How long a demo transfer takes to succeed. */
const MOCK_TRANSFER_MS = 5_000;
const MOCK_CHANNEL = { balance: 20_000_000, accountNumberMasked: "****8888" };

const nowIso = () => new Date().toISOString();

const makeRefund = (
  seed: Pick<
    CmsMockRefund,
    | "id"
    | "bookingCode"
    | "userId"
    | "userFullName"
    | "locationName"
    | "totalAmount"
    | "refundPercentage"
    | "bankName"
    | "accountNumber"
    | "accountHolder"
    | "status"
    | "reason"
    | "cancelledAt"
    | "checkInAt"
  > &
    Partial<CmsMockRefund>,
): CmsMockRefund => {
  const refundAmount = (seed.totalAmount * seed.refundPercentage) / 100;
  return {
    userEmail: null,
    bankBin: MOCK_BANKS.find(({ name }) => name === seed.bankName)?.bin ?? null,
    refundAmount,
    cancellationFee: seed.totalAmount - refundAmount,
    adminNote: null,
    manualBy: null,
    transferReference: null,
    transferError: null,
    processedAt: null,
    createdAt: seed.cancelledAt,
    updatedAt: seed.cancelledAt,
    ...seed,
  };
};

const makePayout = (
  seed: Pick<CmsMockPayout, "id" | "bookingCode" | "amount" | "createdAt"> &
    Partial<CmsMockPayout>,
): CmsMockPayout => ({
  locationName: "Sơn Trà Breeze Studio — Mỹ Khê",
  ownerId: 102,
  ownerName: "Trần Quốc Bảo",
  ownerEmail: "owner@stayhub.vn",
  source: "CANCELLATION",
  ownerReportedNoShowCount: 1,
  ownerFinishedCount: 24,
  status: "PENDING",
  transferError: null,
  claimVersion: 0,
  claimedBy: null,
  claimedAt: null,
  account: null,
  transferReference: null,
  paidAt: null,
  history: [],
  ...seed,
});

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
    {
      id: 3,
      userId: 1,
      title: "Yêu cầu hoàn tiền mới cần đối soát",
      message: "Khách Phạm Gia Huy yêu cầu hoàn 133.500đ cho đơn SHB-20261219-09.",
      isRead: false,
      createdAt: "2026-12-20T18:10:00.000Z",
      updatedAt: "2026-12-20T18:10:00.000Z",
    },
    {
      id: 4,
      userId: 102,
      title: "Đánh giá 5 sao mới",
      message: "Nguyễn Minh Anh vừa đánh giá 5 sao cho The Coastal Teal Suite.",
      isRead: true,
      createdAt: "2026-12-19T11:20:00.000Z",
      updatedAt: "2026-12-19T11:20:00.000Z",
    },
    {
      id: 5,
      userId: 1,
      title: "Hoàn tất đối soát kỳ T12",
      message: "Đã giải ngân thành công 28.900.000đ cho chủ phòng Nguyễn Đức Minh.",
      isRead: true,
      createdAt: "2026-12-18T16:00:00.000Z",
      updatedAt: "2026-12-18T16:00:00.000Z",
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
    { id: 6, name: "Bữa sáng miễn phí", icon: "coffee", isActive: true },
  ],
  refunds: [
    makeRefund({
      id: 1001,
      bookingCode: "SHB-20261219-09",
      userId: 103,
      userFullName: "Phạm Gia Huy",
      locationName: "The Coastal Teal Suite — Hồ Tây",
      totalAmount: 267000,
      refundPercentage: 100,
      bankName: "Vietcombank",
      accountNumber: "0011004567890",
      accountHolder: "PHAM GIA HUY",
      status: "PENDING",
      reason: "Đổi lịch công tác.",
      cancelledAt: "2026-12-18T10:00:00.000Z",
      checkInAt: "2026-12-21T16:00:00.000Z",
    }),
    makeRefund({
      id: 1002,
      bookingCode: "SHB-20261217-04",
      userId: 104,
      userFullName: "Vũ Khánh Linh",
      locationName: "Sơn Trà Breeze Studio — Mỹ Khê",
      totalAmount: 180000,
      refundPercentage: 50,
      bankName: "Techcombank",
      accountNumber: "19034567890123",
      accountHolder: "VU KHANH LINH",
      status: "COMPLETED",
      reason: "Thay đổi lịch trình công tác.",
      cancelledAt: "2026-12-17T09:05:00.000Z",
      checkInAt: "2026-12-19T14:00:00.000Z",
      transferReference: "FT26351000123",
      processedAt: "2026-12-17T10:00:00.000Z",
    }),
    makeRefund({
      id: 1003,
      bookingCode: "SHB-20261221-06",
      userId: 105,
      userFullName: "Hoàng Tuấn Kiệt",
      locationName: "Sơn Trà Breeze Studio — Mỹ Khê",
      totalAmount: 360000,
      refundPercentage: 100,
      bankName: "MB Bank",
      accountNumber: "0988665544001",
      accountHolder: "HOANG TUAN KIET",
      status: "FAILED",
      reason: "Cơ sở bảo trì đột xuất.",
      cancelledAt: "2026-12-15T10:15:00.000Z",
      checkInAt: "2026-12-18T14:00:00.000Z",
      transferError: "Số tài khoản không tồn tại",
    }),
    makeRefund({
      id: 1004,
      bookingCode: "SHB-20261214-12",
      userId: 106,
      userFullName: "Trần Mai Phương",
      locationName: "Saigon Horizon Loft — Quận 1",
      totalAmount: 345000,
      refundPercentage: 50,
      bankName: "ACB",
      accountNumber: "112233445566",
      accountHolder: "TRAN MAI PHUONG",
      status: "NEEDS_BANK_INFO",
      reason: "Đặt nhầm ngày nhận phòng.",
      cancelledAt: "2026-12-14T15:40:00.000Z",
      checkInAt: "2026-12-16T14:00:00.000Z",
      adminNote: "Tên chủ tài khoản không khớp",
    }),
    makeRefund({
      id: 1005,
      bookingCode: "SHB-20261210-08",
      userId: 107,
      userFullName: "Đỗ Quang Vinh",
      locationName: "Đà Lạt Pinewood Cabin",
      totalAmount: 202500,
      refundPercentage: 50,
      bankName: "BIDV",
      accountNumber: "3141000998877",
      accountHolder: "DO QUANG VINH",
      status: "REJECTED",
      reason: "Có việc đột xuất.",
      cancelledAt: "2026-12-10T20:00:00.000Z",
      checkInAt: "2026-12-12T02:00:00.000Z",
      adminNote: "Trùng với yêu cầu đã hoàn.",
    }),
  ],
  locations: [
    {
      id: 1,
      name: "The Coastal Teal Suite — Hồ Tây",
      description: "Suite hướng hồ thoáng đãng, nội thất tối giản, phù hợp nghỉ dưỡng và làm việc từ xa.",
      ownerId: 102,
      price: 890000,
      priceUnit: "đêm",
      hourlyPrice: 220000,
      nightlyPrice: 890000,
      minHours: 2,
      bufferMinutes: 30,
      area: 42,
      averageRating: 4.9,
      status: "active",
      isActive: true,
      isLocked: false,
      createdAt: "2026-11-01T08:00:00.000Z",
      address: {
        id: 11,
        fullAddress: "28 Quảng An, Tây Hồ, Hà Nội",
        province: "Hà Nội",
        district: "Tây Hồ",
        country: "Việt Nam",
        region: "Miền Bắc",
        lat: 21.0616,
        lng: 105.8239,
      },
      type: { id: 1, name: "Khách sạn Boutique", code: "HOTEL" },
      thumbnailMedia: null,
    },
    {
      id: 2,
      name: "Sơn Trà Breeze Studio — Mỹ Khê",
      description: "Studio ngập ánh sáng cách bãi biển Mỹ Khê 200m, ban công rộng.",
      ownerId: 102,
      price: 720000,
      priceUnit: "đêm",
      hourlyPrice: 180000,
      nightlyPrice: 720000,
      minHours: 2,
      bufferMinutes: 30,
      area: 36,
      averageRating: 4.8,
      status: "active",
      isActive: true,
      isLocked: false,
      createdAt: "2026-11-05T08:00:00.000Z",
      address: {
        id: 12,
        fullAddress: "112 Võ Nguyên Giáp, Sơn Trà, Đà Nẵng",
        province: "Đà Nẵng",
        district: "Sơn Trà",
        country: "Việt Nam",
        region: "Miền Trung",
        lat: 16.0678,
        lng: 108.2471,
      },
      type: { id: 2, name: "Căn hộ Studio", code: "STUDIO" },
      thumbnailMedia: null,
    },
    {
      id: 3,
      name: "Saigon Horizon Loft — Quận 1",
      description: "Căn hộ loft trần cao ngay trung tâm Quận 1, tiện nghi cao cấp.",
      ownerId: 102,
      price: 1150000,
      priceUnit: "đêm",
      hourlyPrice: 280000,
      nightlyPrice: 1150000,
      minHours: 3,
      bufferMinutes: 45,
      area: 54,
      averageRating: 4.7,
      status: "active",
      isActive: true,
      isLocked: false,
      createdAt: "2026-11-08T08:00:00.000Z",
      address: {
        id: 13,
        fullAddress: "45 Lý Tự Trọng, Quận 1, TP. Hồ Chí Minh",
        province: "TP. Hồ Chí Minh",
        district: "Quận 1",
        country: "Việt Nam",
        region: "Miền Nam",
        lat: 10.7798,
        lng: 106.7011,
      },
      type: { id: 2, name: "Căn hộ Studio", code: "STUDIO" },
      thumbnailMedia: null,
    },
    {
      id: 4,
      name: "Hội An Lantern Villa — Cẩm Nam",
      description: "Villa nguyên căn có hồ bơi riêng, cách phố cổ 5 phút đi bộ.",
      ownerId: 201,
      price: 2400000,
      priceUnit: "đêm",
      hourlyPrice: 450000,
      nightlyPrice: 2400000,
      minHours: 4,
      bufferMinutes: 60,
      area: 120,
      averageRating: 4.9,
      status: "pending",
      isActive: false,
      isLocked: false,
      createdAt: "2026-12-20T09:00:00.000Z",
      address: {
        id: 14,
        fullAddress: "18 Nguyễn Duy Hiệu, Cẩm Nam, Hội An",
        province: "Quảng Nam",
        district: "Hội An",
        country: "Việt Nam",
        region: "Miền Trung",
        lat: 15.8758,
        lng: 108.3352,
      },
      type: { id: 3, name: "Villa nghỉ dưỡng", code: "VILLA" },
      thumbnailMedia: null,
    },
    {
      id: 5,
      name: "Đà Lạt Pinewood Cabin",
      description: "Nhà gỗ giữa rừng thông có lò sưởi, thích hợp cho nhóm bạn hoặc cặp đôi.",
      ownerId: 202,
      price: 1350000,
      priceUnit: "đêm",
      hourlyPrice: 300000,
      nightlyPrice: 1350000,
      minHours: 3,
      bufferMinutes: 30,
      area: 68,
      averageRating: 4.8,
      status: "active",
      isActive: true,
      isLocked: false,
      createdAt: "2026-12-02T08:00:00.000Z",
      address: {
        id: 15,
        fullAddress: "12 Khe Sanh, Phường 10, Đà Lạt",
        province: "Lâm Đồng",
        district: "Đà Lạt",
        country: "Việt Nam",
        region: "Tây Nguyên",
        lat: 11.9355,
        lng: 108.4581,
      },
      type: { id: 4, name: "Homestay", code: "HOMESTAY" },
      thumbnailMedia: null,
    },
    {
      id: 6,
      name: "Nha Trang Pearl Penthouse",
      description: "Penthouse view vịnh Nha Trang, tạm ẩn để nâng cấp nội thất.",
      ownerId: 102,
      price: 1950000,
      priceUnit: "đêm",
      hourlyPrice: 400000,
      nightlyPrice: 1950000,
      minHours: 3,
      bufferMinutes: 45,
      area: 95,
      averageRating: 4.6,
      status: "hidden",
      isActive: false,
      isLocked: false,
      createdAt: "2026-12-14T08:00:00.000Z",
      address: {
        id: 16,
        fullAddress: "88 Trần Phú, Lộc Thọ, Nha Trang",
        province: "Khánh Hòa",
        district: "Nha Trang",
        country: "Việt Nam",
        region: "Miền Trung",
        lat: 12.2388,
        lng: 109.1967,
      },
      type: { id: 1, name: "Khách sạn Boutique", code: "HOTEL" },
      thumbnailMedia: null,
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
      startDate: "2026-12-21",
      endDate: "2026-12-23",
      totalAmount: 1780000,
      depositAmount: 267000,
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
    {
      id: 503,
      bookingCode: "SHB-20261221-03",
      locationId: 3,
      locationName: "Saigon Horizon Loft — Quận 1",
      customerName: "Vũ Khánh Linh",
      customerEmail: "linh.vu@stayhub.vn",
      bookingType: "NIGHTLY",
      startDate: "2026-12-22",
      endDate: "2026-12-23",
      totalAmount: 1150000,
      depositAmount: 172500,
      status: "PENDING",
      paymentStatus: "PENDING",
      createdAt: "2026-12-20T14:10:00.000Z",
    },
    {
      id: 504,
      bookingCode: "SHB-20261221-04",
      locationId: 1,
      locationName: "The Coastal Teal Suite — Hồ Tây",
      customerName: "Trần Mai Phương",
      customerEmail: "phuong.tran@stayhub.vn",
      bookingType: "NIGHTLY",
      startDate: "2026-12-24",
      endDate: "2026-12-27",
      totalAmount: 2670000,
      depositAmount: 400500,
      status: "CONFIRMED",
      paymentStatus: "PAID",
      createdAt: "2026-12-19T09:40:00.000Z",
    },
    {
      id: 505,
      bookingCode: "SHB-20261221-05",
      locationId: 5,
      locationName: "Đà Lạt Pinewood Cabin",
      customerName: "Đỗ Quang Vinh",
      customerEmail: "vinh.do@stayhub.vn",
      bookingType: "NIGHTLY",
      startDate: "2026-12-18",
      endDate: "2026-12-20",
      totalAmount: 2700000,
      depositAmount: 405000,
      status: "COMPLETED",
      paymentStatus: "PAID",
      createdAt: "2026-12-17T11:20:00.000Z",
    },
    {
      id: 506,
      bookingCode: "SHB-20261221-06",
      locationId: 2,
      locationName: "Sơn Trà Breeze Studio — Mỹ Khê",
      customerName: "Hoàng Tuấn Kiệt",
      customerEmail: "kiet.hoang@stayhub.vn",
      bookingType: "NIGHTLY",
      startDate: "2026-12-16",
      endDate: "2026-12-17",
      totalAmount: 720000,
      depositAmount: 108000,
      status: "CANCELLED",
      paymentStatus: "REFUNDED",
      createdAt: "2026-12-15T15:30:00.000Z",
    },
    {
      id: 507,
      bookingCode: "SHB-20261221-07",
      locationId: 1,
      locationName: "The Coastal Teal Suite — Hồ Tây",
      customerName: "Bùi Thảo Vy",
      customerEmail: "vy.bui@stayhub.vn",
      bookingType: "NIGHTLY",
      startDate: "2026-12-19",
      endDate: "2026-12-20",
      totalAmount: 890000,
      depositAmount: 267000,
      status: "NO_SHOW",
      paymentStatus: "PAID",
      createdAt: "2026-12-18T09:00:00.000Z",
      noShowState: "DISPUTED",
      noShowAt: "2026-12-20T06:00:00.000Z",
      noShowReportedByOwner: true,
      arrivalNote: "Tôi đến lúc 14:00, lễ tân nói hết phòng.",
    },
  ],
  owners: [
    {
      id: 102,
      email: "owner@stayhub.vn",
      userRole: 1,
      ownerRequestStatus: 2,
      profile: { fullName: "Trần Quốc Bảo", phoneNumber: "0987654321" },
      updatedAt: "2026-12-01T08:00:00.000Z",
    },
    {
      id: 201,
      email: "ha.le@stayhub.vn",
      userRole: 1,
      ownerRequestStatus: 1,
      profile: { fullName: "Lê Thu Hà", phoneNumber: "0905123987" },
      updatedAt: "2026-12-20T10:30:00.000Z",
    },
    {
      id: 202,
      email: "minh.nguyen@stayhub.vn",
      userRole: 1,
      ownerRequestStatus: 2,
      profile: { fullName: "Nguyễn Đức Minh", phoneNumber: "0918445566" },
      updatedAt: "2026-12-10T09:15:00.000Z",
    },
    {
      id: 203,
      email: "vy.pham@stayhub.vn",
      userRole: 1,
      ownerRequestStatus: 1,
      profile: { fullName: "Phạm Thảo Vy", phoneNumber: "0977332211" },
      updatedAt: "2026-12-19T14:00:00.000Z",
    },
    {
      id: 204,
      email: "nam.vo@stayhub.vn",
      userRole: 1,
      ownerRequestStatus: 3,
      profile: { fullName: "Võ Hoàng Nam", phoneNumber: "0934567890" },
      updatedAt: "2026-12-12T16:45:00.000Z",
    },
    {
      id: 205,
      email: "anh.dang@stayhub.vn",
      userRole: 1,
      ownerRequestStatus: 2,
      profile: { fullName: "Đặng Ngọc Ánh", phoneNumber: "0966112233" },
      updatedAt: "2026-12-15T11:20:00.000Z",
    },
  ],
  users: [
    { id: 101, fullName: "Nguyễn Minh Anh", email: "customer@stayhub.vn", phoneNumber: "0912345678", userRole: 2, status: "ACTIVE", createdAt: "2026-10-01T08:00:00.000Z" },
    { id: 102, fullName: "Trần Quốc Bảo", email: "owner@stayhub.vn", phoneNumber: "0987654321", userRole: 1, status: "ACTIVE", createdAt: "2026-10-12T08:00:00.000Z" },
    { id: 103, fullName: "Phạm Gia Huy", email: "huy.pham@stayhub.vn", phoneNumber: "0903112244", userRole: 2, status: "ACTIVE", createdAt: "2026-11-02T08:00:00.000Z" },
    { id: 104, fullName: "Vũ Khánh Linh", email: "linh.vu@stayhub.vn", phoneNumber: "0945778899", userRole: 2, status: "ACTIVE", createdAt: "2026-11-15T08:00:00.000Z" },
    { id: 105, fullName: "Hoàng Tuấn Kiệt", email: "kiet.hoang@stayhub.vn", phoneNumber: "0988665544", userRole: 2, status: "LOCKED", createdAt: "2026-11-20T08:00:00.000Z" },
    { id: 106, fullName: "Trần Mai Phương", email: "phuong.tran@stayhub.vn", phoneNumber: "0933221100", userRole: 2, status: "ACTIVE", createdAt: "2026-12-03T08:00:00.000Z" },
  ],
  reviews: [
    {
      id: 1,
      locationId: 1,
      bookingId: 501,
      userId: 101,
      userFullName: "Nguyễn Minh Anh",
      userAvatarUrl: null,
      rating: 5,
      comment: "Phòng sạch đẹp, view Hồ Tây tuyệt vời, check-in QR cực nhanh.",
      ownerReply: "Cảm ơn bạn đã ủng hộ StayHub! Hẹn gặp lại bạn sớm.",
      isHidden: false,
      createdAt: "2026-12-19T10:00:00.000Z",
    },
    {
      id: 2,
      locationId: 1,
      bookingId: 504,
      userId: 106,
      userFullName: "Trần Mai Phương",
      userAvatarUrl: null,
      rating: 4,
      comment: "Nội thất hiện đại, yên tĩnh. Buổi sáng hơi nhiều ánh nắng.",
      ownerReply: null,
      isHidden: false,
      createdAt: "2026-12-18T14:30:00.000Z",
    },
    {
      id: 3,
      locationId: 2,
      bookingId: 502,
      userId: 103,
      userFullName: "Phạm Gia Huy",
      userAvatarUrl: null,
      rating: 5,
      comment: "Gần biển Mỹ Khê, đi bộ 3 phút tới nơi, chủ nhà nhiệt tình.",
      ownerReply: "Cảm ơn anh Huy đã đánh giá 5 sao cho studio.",
      isHidden: false,
      createdAt: "2026-12-17T09:15:00.000Z",
    },
    {
      id: 4,
      locationId: 2,
      bookingId: 506,
      userId: 105,
      userFullName: "Hoàng Tuấn Kiệt",
      userAvatarUrl: null,
      rating: 2,
      comment: "Bình luận chứa từ ngữ không phù hợp đã được kiểm duyệt.",
      ownerReply: null,
      isHidden: true,
      createdAt: "2026-12-16T18:00:00.000Z",
    },
    {
      id: 5,
      locationId: 3,
      bookingId: 503,
      userId: 104,
      userFullName: "Vũ Khánh Linh",
      userAvatarUrl: null,
      rating: 5,
      comment: "Vị trí Quận 1 quá tiện, phòng trần cao rất thoáng.",
      ownerReply: null,
      isHidden: false,
      createdAt: "2026-12-15T12:45:00.000Z",
    },
    {
      id: 6,
      locationId: 3,
      bookingId: 507,
      userId: 107,
      userFullName: "Bùi Lan Anh",
      userAvatarUrl: null,
      rating: 4,
      comment: "Đầy đủ tiện nghi, wifi mạnh phù hợp workation.",
      ownerReply: "Cảm ơn Lan Anh đã chọn Saigon Horizon Loft!",
      isHidden: false,
      createdAt: "2026-12-14T20:10:00.000Z",
    },
  ],
  questions: [
    {
      id: 1,
      locationId: 1,
      locationName: "The Coastal Teal Suite — Hồ Tây",
      content: "Phòng có bếp để nấu ăn không ạ?",
      answer: null,
      answeredAt: null,
      createdAt: "2026-12-21T08:00:00.000Z",
      isHidden: false,
      asker: { fullName: "Nguyễn Minh Anh", avatarUrl: null },
    },
    {
      id: 2,
      locationId: 2,
      locationName: "Sơn Trà Breeze Studio — Mỹ Khê",
      content: "Có chỗ đậu ô tô gần nhà không?",
      answer: "Có bãi giữ xe cách 100m, miễn phí cho khách ở lại đêm.",
      answeredAt: "2026-12-20T09:00:00.000Z",
      createdAt: "2026-12-20T08:00:00.000Z",
      isHidden: false,
      asker: { fullName: "Vũ Khánh Linh", avatarUrl: null },
    },
    {
      id: 3,
      locationId: 1,
      locationName: "The Coastal Teal Suite — Hồ Tây",
      content: "Nội dung quảng cáo đã bị ẩn.",
      answer: null,
      answeredAt: null,
      createdAt: "2026-12-19T08:00:00.000Z",
      isHidden: true,
      asker: { fullName: "Hoàng Tuấn Kiệt", avatarUrl: null },
    },
  ],
  bankAccounts: {
    102: {
      bankBin: "970436",
      accountNumber: "0021009876543",
      accountHolder: "TRAN QUOC BAO",
      changedAt: "2026-12-01T03:00:00.000Z",
    },
  },
  payouts: [
    makePayout({ id: 501, bookingCode: "SHB-20261217-04", amount: 90_000, createdAt: "2026-12-17T09:05:00.000Z" }),
    makePayout({ id: 502, bookingCode: "SHB-20261215-02", amount: 320_000, createdAt: "2026-12-15T09:05:00.000Z" }),
    makePayout({
      id: 503,
      bookingCode: "SHB-20261214-07",
      amount: 450_000,
      source: "NO_SHOW",
      guestReplied: true,
      createdAt: "2026-12-16T09:05:00.000Z",
    }),
    makePayout({
      id: 504,
      bookingCode: "SHB-20261213-03",
      locationName: "Saigon Horizon Loft — Quận 1",
      ownerId: 202,
      ownerName: "Nguyễn Đức Minh",
      ownerEmail: "minh.nguyen@stayhub.vn",
      amount: 150_000,
      createdAt: "2026-12-13T09:05:00.000Z",
    }),
    makePayout({
      id: 505,
      bookingCode: "SHB-20261201-01",
      amount: 210_000,
      status: "PAID",
      claimVersion: 1,
      claimedBy: 1,
      claimedAt: "2026-12-02T03:00:00.000Z",
      account: {
        bankBin: "970436",
        accountNumber: "0021009876543",
        accountHolder: "TRAN QUOC BAO",
        changedAt: "2026-12-01T03:00:00.000Z",
      },
      transferReference: "FT26336000505",
      paidAt: "2026-12-02T03:10:00.000Z",
      createdAt: "2026-12-01T09:05:00.000Z",
    }),
  ],
  transfers: [],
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
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(CMS_MOCK_RECORDS_STORAGE_KEY);
    } catch {
      // ignore
    }
  }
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

const addMockNotification = (
  state: CmsMockState,
  item: Pick<CmsMockNotification, "userId" | "type" | "title" | "message">,
) => {
  state.notifications = [
    { id: Date.now(), isRead: false, createdAt: nowIso(), updatedAt: nowIso(), ...item },
    ...state.notifications,
  ];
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

const BOOKING_STATUSES = [
  "CREATED",
  "PENDING",
  "CONFIRMED",
  "CANCELLED",
  "COMPLETED",
  "CHECKED_IN",
  "NO_SHOW",
];

type MockBooking = Record<string, unknown>;

/** A stored booking as `GET /admin/bookings` returns it. */
const toAdminBooking = (booking: MockBooking) => ({
  id: booking.id,
  bookingCode: booking.bookingCode,
  bookingType: booking.bookingType,
  createdAt: booking.createdAt,
  status: BOOKING_STATUSES.indexOf(String(booking.status)),
  noShowState: booking.noShowState ?? null,
  noShowAt: booking.noShowAt ?? null,
  noShowReportedByOwner: Boolean(booking.noShowReportedByOwner),
  arrivalNote: booking.arrivalNote ?? null,
  cancelReason: booking.cancelReason ?? null,
  cancelledByAdmin: Boolean(booking.cancelledByAdmin),
  startDate: booking.startDate,
  endDate: booking.endDate,
  startTime: null,
  endTime: null,
  totalAmount: booking.totalAmount,
  depositAmount: booking.paymentStatus === "PENDING" ? 0 : booking.depositAmount,
  location: { id: booking.locationId, name: booking.locationName },
  guest: {
    id: 1000 + Number(booking.id),
    fullName: booking.customerName,
    email: booking.customerEmail,
    phone: null,
  },
  owner: { id: 102, fullName: "Trần Quốc Bảo", reportedNoShowCount: 3, finishedCount: 40 },
});

const cancelMockBooking = (booking: MockBooking, reason: unknown) =>
  Object.assign(booking, {
    status: "CANCELLED",
    cancelReason: reason,
    cancelledByAdmin: true,
    noShowState: null,
  });

const upcomingOf = (bookings: MockBooking[], locationId: number) =>
  bookings.filter(
    (booking) =>
      booking.locationId === locationId &&
      ["CREATED", "PENDING", "CONFIRMED"].includes(String(booking.status)),
  );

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
  extra: object = {},
) =>
  new AxiosError(message, "ERR_BAD_REQUEST", config, undefined, {
    data: { message, statusCode: status, ...extra },
    status,
    statusText: message,
    headers: {},
    config,
  });

interface MockTarget {
  id: number;
  amount: number;
  bankBin: string | null;
  accountNumber: string;
  accountHolder: string;
}
const mockFingerprint = (targets: MockTarget[]) => JSON.stringify(targets);
const refundTarget = (refund: CmsMockRefund): MockTarget => ({
  id: refund.id,
  amount: refund.refundAmount,
  bankBin: refund.bankBin,
  accountNumber: refund.accountNumber,
  accountHolder: refund.accountHolder,
});
const isWaiting = ({ status }: { status: string }) =>
  status === "PENDING" || status === "FAILED";
const isLive = ({ status }: CmsMockTransfer) =>
  ["QUEUED", "SENDING", "SENT"].includes(status);

/** Demo transfers succeed on the first request made after a few seconds. */
const settleMockTransfers = (state: CmsMockState): boolean => {
  const due = state.transfers.filter(
    (row) =>
      isLive(row) && Date.now() - Date.parse(row.createdAt) >= MOCK_TRANSFER_MS,
  );
  for (const row of due) {
    Object.assign(row, {
      status: "SUCCEEDED",
      bankReference: `FT${row.id}`,
      recipientName: row.accountHolder,
      completedAt: nowIso(),
    });
    const refund =
      row.source === "refunds" && state.refunds.find((r) => r.id === row.sourceId);
    if (refund) {
      Object.assign(refund, {
        status: "COMPLETED",
        transferReference: row.bankReference,
        processedAt: nowIso(),
        updatedAt: nowIso(),
      });
    }
    const payout =
      row.source === "payouts" && state.payouts.find((p) => p.id === row.sourceId);
    if (payout) {
      Object.assign(payout, {
        status: "PAID",
        transferReference: row.bankReference,
        paidAt: nowIso(),
      });
    }
  }
  return due.length > 0;
};

type MockAnswer =
  | { data: unknown }
  | { rows: unknown[]; extra?: Record<string, unknown> }
  | { status: number; error: string };

/** Automatic transfers, owner payouts and the owner's bank account. */
const handleMockMoney = (
  state: CmsMockState,
  method: string,
  path: string,
  params: Record<string, unknown>,
  body: Record<string, unknown>,
): MockAnswer | null => {
  const me = state.currentUser;
  const refuse = (status: number, error: string) => ({ status, error });
  const route = `${method} ${path}`;

  const accountOf = (payout: CmsMockPayout) =>
    payout.account ?? state.bankAccounts[payout.ownerId] ?? null;
  const payoutTarget = (payout: CmsMockPayout): MockTarget => ({
    id: payout.id,
    amount: payout.amount,
    bankBin: accountOf(payout)?.bankBin ?? null,
    accountNumber: accountOf(payout)?.accountNumber ?? "",
    accountHolder: accountOf(payout)?.accountHolder ?? "",
  });
  const adminRow = (payout: CmsMockPayout) => {
    const held = payout.account;
    const account = accountOf(payout);
    const current = state.bankAccounts[payout.ownerId];
    return {
      // The real API sends neither the history nor the location in a list, but
      // no screen depends on their absence.
      ...payout,
      account: undefined,
      hasBankAccount: Boolean(account),
      bankAccountChangedAt: current?.changedAt ?? null,
      bankName: bankNameOf(account?.bankBin),
      accountNumberMasked: account && maskAccount(account.accountNumber),
      accountHolder: account?.accountHolder ?? null,
      automatic: state.transfers.some(
        (t) => t.source === "payouts" && t.sourceId === payout.id && t.status !== "FAILED",
      ),
      fingerprint: account ? mockFingerprint([payoutTarget(payout)]) : null,
      bankAccountChangedSinceClaim: Boolean(
        payout.status === "PROCESSING" &&
          held &&
          current &&
          held.changedAt !== current.changedAt,
      ),
    };
  };
  const payoutDetail = (payout: CmsMockPayout) => ({
    ...adminRow(payout),
    bank:
      payout.account &&
      (payout.status === "PAID" ||
        (payout.status === "PROCESSING" && payout.claimedBy === me.id))
        ? {
            bankBin: payout.account.bankBin,
            bankName: bankNameOf(payout.account.bankBin),
            accountNumber: payout.account.accountNumber,
            accountHolder: payout.account.accountHolder,
          }
        : null,
    history: payout.history,
  });
  const log = (
    payout: CmsMockPayout,
    action: CmsMockPayout["history"][number]["action"],
    reason: string | null = null,
  ) =>
    payout.history.push({
      action,
      claimVersion: payout.claimVersion,
      adminId: me.id,
      adminName: me.fullName,
      at: nowIso(),
      bankName: bankNameOf(payout.account?.bankBin),
      accountNumberMasked:
        payout.account && maskAccount(payout.account.accountNumber),
      accountHolder: payout.account?.accountHolder ?? null,
      reason,
    });
  const startPayout = (payout: CmsMockPayout) => {
    Object.assign(payout, {
      account: { ...state.bankAccounts[payout.ownerId] },
      status: "PROCESSING",
      claimVersion: payout.claimVersion + 1,
      claimedBy: me.id,
      claimedAt: nowIso(),
      transferError: null,
    });
    log(payout, "CLAIM");
  };
  const send = (source: MockTransferSource, target: MockTarget) => {
    const refund = state.refunds.find((r) => r.id === target.id);
    const payout = state.payouts.find((p) => p.id === target.id);
    if (source === "refunds" && refund) {
      Object.assign(refund, {
        status: "PROCESSING",
        bankBin: target.bankBin,
        transferError: null,
        updatedAt: nowIso(),
      });
    }
    if (source === "payouts" && payout) startPayout(payout);
    const attempt =
      1 +
      state.transfers.filter((t) => t.source === source && t.sourceId === target.id)
        .length;
    state.transfers.push({
      source,
      sourceId: target.id,
      id: state.transfers.length + 9001,
      attempt,
      referenceId: `${source === "refunds" ? "RF" : "PO"}-${target.id}-${attempt}`,
      status: "SENT",
      amount: target.amount,
      bankName: bankNameOf(target.bankBin) ?? "",
      accountNumberMasked: maskAccount(target.accountNumber),
      accountHolder: target.accountHolder,
      gatewayId: null,
      bankReference: null,
      recipientName: null,
      needsResolution: false,
      errorMessage: null,
      approvedBy: me.id,
      resolvedBy: null,
      resolveNote: null,
      createdAt: nowIso(),
      completedAt: null,
    });
  };

  if (route === "get /banks") return { data: MOCK_BANKS };
  if (route === "get /admin/transfers/balance") {
    return { data: { configured: true, ...MOCK_CHANNEL } };
  }

  const bulk = path.match(/^\/admin\/(refunds|payouts)\/(approval-preview|approve-all)$/);
  if (bulk) {
    const source = bulk[1] as MockTransferSource;
    const candidates =
      source === "refunds"
        ? state.refunds
            .filter(({ status }) => status === "PENDING")
            .map((r) => ({
              target: refundTarget(r),
              reason: r.bankBin ? null : "BANK_UNKNOWN",
            }))
        : state.payouts
            .filter(({ status }) => status === "PENDING")
            .map((p) => ({
              target: payoutTarget(p),
              reason:
                p.source === "NO_SHOW"
                  ? "NO_SHOW_REVIEW"
                  : accountOf(p)
                    ? null
                    : "NO_BANK_ACCOUNT",
            }));
    const targets = candidates.filter(({ reason }) => !reason).map(({ target }) => target);
    const totalAmount = targets.reduce((sum, { amount }) => sum + amount, 0);
    if (method === "get") {
      return {
        data: {
          ids: targets.map(({ id }) => id),
          fingerprint: mockFingerprint(targets),
          count: targets.length,
          totalAmount,
          balance: MOCK_CHANNEL.balance,
          configured: true,
          remaining: 0,
          items: targets.map((target) => ({
            id: target.id,
            amount: target.amount,
            bankName: bankNameOf(target.bankBin),
            accountNumberMasked: maskAccount(target.accountNumber),
            accountHolder: target.accountHolder,
          })),
          skipped: candidates
            .filter(({ reason }) => reason)
            .map(({ target, reason }) => ({ id: target.id, reason })),
        },
      };
    }
    if (body.fingerprint !== mockFingerprint(targets)) {
      return refuse(409, "Danh sách đã thay đổi. Vui lòng xem lại trước khi duyệt.");
    }
    targets.forEach((target) => send(source, target));
    return { data: { approved: targets.length, totalAmount } };
  }

  const single = path.match(/^\/admin\/(refunds|payouts)\/(\d+)\/(approve|transfers)$/);
  if (single) {
    const source = single[1] as MockTransferSource;
    const id = Number(single[2]);
    if (single[3] === "transfers") {
      return {
        data: state.transfers
          .filter((t) => t.source === source && t.sourceId === id)
          .reverse(),
      };
    }
    const refund = state.refunds.find((r) => r.id === id);
    const payout = state.payouts.find((p) => p.id === id);
    const row = source === "refunds" ? refund : payout;
    if (!row) return refuse(404, "Không tìm thấy khoản này");
    if (!isWaiting(row)) {
      return refuse(409, "Khoản này không ở trạng thái chờ duyệt hoặc chuyển tiền lỗi");
    }
    const target =
      source === "refunds" && refund ? refundTarget(refund) : payoutTarget(payout!);
    if (source === "payouts" && !accountOf(payout!)) {
      return refuse(409, "Chủ cơ sở chưa khai báo tài khoản");
    }
    if (body.fingerprint !== mockFingerprint([target])) {
      return refuse(
        409,
        "Số tiền hoặc tài khoản nhận đã thay đổi. Vui lòng xem lại trước khi duyệt.",
      );
    }
    const bankBin = target.bankBin ?? (body.bankBin ? String(body.bankBin) : null);
    if (!bankBin) return refuse(400, "Vui lòng chọn ngân hàng nhận tiền");
    send(source, { ...target, bankBin });
    return { data: { id, status: "PROCESSING" } };
  }

  if (route === "get /admin/payouts") {
    return {
      rows: state.payouts
        .filter((p) => !params.status || p.status === params.status)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map(adminRow),
    };
  }
  const one = path.match(/^\/admin\/payouts\/(\d+)(?:\/(claim|confirm|release))?$/);
  if (one) {
    const payout = state.payouts.find((p) => p.id === Number(one[1]));
    if (!payout) return refuse(404, "Không tìm thấy khoản chi trả");
    const action = one[2];
    if (action === "claim") {
      if (!isWaiting(payout)) return refuse(409, "Khoản này đang được xử lý");
      if (!accountOf(payout)) return refuse(409, "Chủ cơ sở chưa khai báo tài khoản");
      startPayout(payout);
    } else if (action) {
      if (payout.status !== "PROCESSING" || adminRow(payout).automatic) {
        return refuse(409, "Khoản này không ở trạng thái đang chuyển tay");
      }
      if (action === "confirm") {
        Object.assign(payout, {
          status: "PAID",
          transferReference: String(body.transferReference),
          paidAt: nowIso(),
        });
        log(payout, "CONFIRM");
      } else {
        log(payout, "RELEASE", String(body.reason));
        Object.assign(payout, {
          status: "PENDING",
          claimedBy: null,
          claimedAt: null,
          account: null,
        });
      }
    }
    return { data: payoutDetail(payout) };
  }

  const ownerId = me.ownerId ?? me.id;
  if (path === "/owner/bank-account") {
    if (method === "put") {
      const changedAt = nowIso();
      state.bankAccounts[ownerId] = {
        bankBin: String(body.bankBin),
        accountNumber: String(body.accountNumber),
        accountHolder: String(body.accountHolder).toUpperCase(),
        changedAt,
      };
    }
    const account = state.bankAccounts[ownerId];
    if (!account) return { data: null };
    return {
      data: {
        bankBin: account.bankBin,
        bankName: bankNameOf(account.bankBin),
        accountNumberMasked: maskAccount(account.accountNumber),
        accountHolder: account.accountHolder,
        changedAt: account.changedAt,
        ...(method === "put"
          ? {
              processingPayouts: state.payouts.filter(
                (p) =>
                  p.ownerId === ownerId &&
                  p.status === "PROCESSING" &&
                  p.account?.accountNumber !== account.accountNumber,
              ).length,
            }
          : {}),
      },
    };
  }
  if (route === "get /owner/payouts") {
    const own = state.payouts
      .filter((p) => p.ownerId === ownerId)
      .map((p) => ({
        id: p.id,
        bookingCode: p.bookingCode,
        locationName: p.locationName,
        amount: p.amount,
        status: p.status === "FAILED" ? "PENDING" : p.status,
        accountNumberMasked: p.account && maskAccount(p.account.accountNumber),
        transferReference: p.transferReference,
        paidAt: p.paidAt,
        createdAt: p.createdAt,
      }));
    const sum = (status: string) =>
      own.filter((p) => p.status === status).reduce((total, p) => total + p.amount, 0);
    return {
      rows: own.filter((p) => !params.status || p.status === params.status),
      extra: {
        summary: {
          pendingAmount: sum("PENDING"),
          processingAmount: sum("PROCESSING"),
          paidAmount: sum("PAID"),
        },
      },
    };
  }
  return null;
};

export const cmsMockAdapter: AxiosAdapter = async (config) => {
  await new Promise((r) => setTimeout(r, 80));
  const method = (config.method || "get").toLowerCase();
  const path = getPath(config.url);
  const body = parseBody(config.data);
  const params = (config.params ?? {}) as Record<string, unknown>;
  const state = readState();

  // --- AUTH ---
  // --- UNLOCK REQUESTS OF ACCOUNTS ---
  const accountRequests = (state.accountUnlockRequests ??= []); // Newest first.
  const lockedUserOf = (email: unknown) =>
    state.users.find(
      (user) =>
        user.status === "LOCKED" && user.email === String(email).trim().toLowerCase(),
    );
  if (method === "post" && path === "/auth/unlock-requests") {
    const user = lockedUserOf(body.email);
    if (!user) throw makeError(config, 409, "Tài khoản này không bị khóa");
    const userId = Number(user.id);
    if (accountRequests.some((item) => item.userId === userId && item.status === "PENDING")) {
      throw makeError(config, 409, "Bạn đã gửi yêu cầu mở khóa. Vui lòng đợi Quản trị viên xử lý.");
    }
    const created: CmsMockAccountUnlockRequest = {
      id: accountRequests.length + 1,
      userId,
      message: String(body.message),
      status: "PENDING",
      rejectReason: null,
      createdAt: nowIso(),
      decidedAt: null,
    };
    accountRequests.unshift(created);
    addMockNotification(state, {
      userId: ADMIN_USER.id,
      type: "ACCOUNT_UNLOCK_REQUESTED",
      title: "Yêu cầu mở khóa tài khoản",
      message: `${user.email}: ${created.message}`,
    });
    writeState(state);
    return makeResponse(config, created, 201);
  }
  if (method === "post" && path === "/auth/sign-in") {
    const email = String(body.email || "").toLowerCase();
    const locked = lockedUserOf(email);
    if (locked) {
      throw makeError(config, 401, "Tài khoản đã bị khóa", {
        code: "AUTH_ACCOUNT_BLOCKED",
        lock: {
          reason: locked.lockReason ?? null,
          lockedAt: locked.lockedAt ?? null,
          // One accepted belongs to an earlier lock.
          unlockRequest:
            accountRequests.find(
              ({ userId, createdAt }) =>
                userId === locked.id && createdAt >= String(locked.lockedAt ?? ""),
            ) ?? null,
        },
      });
    }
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
  if (method === "post" && path === "/auth/reset-password") {
    return makeResponse(config, { message: "Thành công (Mock)." }, 201);
  }

  // --- NOTIFICATIONS ---
  if (method === "get" && path === "/notifications/me") {
    const items = state.notifications.filter(({ userId }) => userId === state.currentUser.id);
    return makeResponse(config, {
      items,
      unreadCount: items.filter(({ isRead }) => !isRead).length,
    });
  }
  if (method === "patch" && path === "/notifications/read-all") {
    const isMine = (n: CmsMockNotification) => !n.isRead && n.userId === state.currentUser.id;
    const updated = state.notifications.filter(isMine).length;
    state.notifications = state.notifications.map((n) => (isMine(n) ? { ...n, isRead: true } : n));
    writeState(state);
    return makeResponse(config, { updated });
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
  if (method === "get" && path === "/admin/reports/provinces") {
    return makeResponse(config, ["Đà Nẵng", "Hà Nội", "TP. Hồ Chí Minh"]);
  }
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
    const patch =
      typeof body.code === "string"
        ? { ...body, code: String(body.code).trim().toUpperCase() }
        : body;
    state.categories = state.categories.map((c) =>
      c.id === id ? { ...c, ...patch } : c,
    );
    writeState(state);
    return makeResponse(config, state.categories.find((c) => c.id === id));
  }
  if (method === "delete" && toggleCatMatch) {
    const id = Number(toggleCatMatch[1]);
    state.categories = state.categories.filter((c) => c.id !== id);
    writeState(state);
    return makeResponse(config, { deleted: true, id });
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
  if (method === "delete" && svcMatch) {
    const id = Number(svcMatch[1]);
    state.services = state.services.filter((s) => s.id !== id);
    writeState(state);
    return makeResponse(config, { deleted: true, id });
  }

  const paginate = <T>(rows: T[]) => {
    const page = Number(params.page ?? 1);
    const limit = Number(params.limit ?? 10);
    return {
      data: rows.slice((page - 1) * limit, page * limit),
      meta: {
        page,
        limit,
        total: rows.length,
        totalPages: Math.ceil(rows.length / limit),
      },
    };
  };
  const matches = (...values: string[]) =>
    values
      .join(" ")
      .toLowerCase()
      .includes(String(params.search ?? "").trim().toLowerCase());

  // --- AUTOMATIC TRANSFERS AND PAYOUTS ---
  if (settleMockTransfers(state)) writeState(state);
  const money = handleMockMoney(state, method, path, params, body);
  if (money) {
    if ("error" in money) throw makeError(config, money.status, money.error);
    if (method !== "get") writeState(state);
    return makeResponse(
      config,
      "rows" in money ? { ...paginate(money.rows), ...money.extra } : money.data,
    );
  }

  // --- REFUNDS (UC-10.4) ---
  if (method === "get" && path === "/admin/refunds") {
    const direction = params.sortOrder === "ASC" ? 1 : -1;
    const rows = state.refunds
      .filter(
        (r) =>
          (!params.status || r.status === params.status) &&
          matches(
            r.bookingCode,
            r.userFullName,
            r.locationName,
            r.bankName,
            r.accountNumber,
          ),
      )
      .sort(
        (a, b) =>
          direction *
          (params.sortBy === "amount"
            ? a.refundAmount - b.refundAmount
            : a.createdAt.localeCompare(b.createdAt)),
      );
    return makeResponse(
      config,
      paginate(
        rows.map((r) => ({ ...r, fingerprint: mockFingerprint([refundTarget(r)]) })),
      ),
    );
  }
  const refundMatch = path.match(/^\/admin\/refunds\/(\d+)(?:\/([\w-]+))?$/);
  if (refundMatch && (method === "post" || method === "patch")) {
    const refund = state.refunds.find((r) => r.id === Number(refundMatch[1]));
    if (!refund) {
      throw makeError(config, 404, "Không tìm thấy yêu cầu hoàn tiền");
    }
    const waiting: CmsMockRefund["status"][] = ["PENDING", "FAILED"];
    const action =
      refundMatch[2] ?? (body.status === "COMPLETED" ? "complete" : "reject");
    const steps: Record<
      string,
      { from: CmsMockRefund["status"][]; change: Partial<CmsMockRefund> }
    > = {
      "manual-claim": {
        from: waiting,
        change: { status: "MANUAL", manualBy: state.currentUser.id },
      },
      "manual-release": {
        from: ["MANUAL"],
        change: { status: "PENDING", manualBy: null },
      },
      "request-bank-update": {
        from: waiting,
        change: { status: "NEEDS_BANK_INFO", adminNote: String(body.reason) },
      },
      "cancel-bank-update": {
        from: ["NEEDS_BANK_INFO"],
        change: { status: "FAILED", adminNote: null },
      },
      complete: {
        from: ["MANUAL"],
        change: {
          status: "COMPLETED",
          transferReference: String(body.transferReference),
          adminNote: body.adminNote ? String(body.adminNote) : null,
          processedAt: nowIso(),
        },
      },
      reject: {
        from: [...waiting, "NEEDS_BANK_INFO"],
        change: {
          status: "REJECTED",
          adminNote: String(body.adminNote),
          processedAt: nowIso(),
        },
      },
    };
    const step = steps[action];
    if (!step?.from.includes(refund.status)) {
      throw makeError(
        config,
        409,
        "Trạng thái hiện tại của yêu cầu hoàn tiền không cho phép thao tác này",
      );
    }
    Object.assign(refund, step.change, { updatedAt: nowIso() });
    writeState(state);
    return makeResponse(config, refund);
  }

  // --- PUBLIC Q&A ---
  if (method === "get" && path === "/owner/questions") {
    const own = state.questions.filter(
      (q) => !params.locationId || q.locationId === Number(params.locationId),
    );
    const rows = own.filter(
      (q) =>
        params.answered === undefined ||
        Boolean(q.answeredAt) === (String(params.answered) === "true"),
    );
    return makeResponse(config, {
      ...paginate(rows),
      unansweredCount: state.questions.filter(
        (q) => !q.answeredAt && !q.isHidden,
      ).length,
    });
  }
  if (method === "get" && path === "/admin/location-questions") {
    const rows = state.questions.filter(
      (q) =>
        (params.isHidden === undefined ||
          q.isHidden === (String(params.isHidden) === "true")) &&
        matches(q.content, q.answer ?? "", q.locationName),
    );
    return makeResponse(config, paginate(rows));
  }
  const questionMatch = path.match(
    /^\/(?:owner\/questions\/(\d+)\/answer|admin\/location-questions\/(\d+)\/visibility)$/,
  );
  if (method === "patch" && questionMatch) {
    const question = state.questions.find(
      (q) => q.id === Number(questionMatch[1] ?? questionMatch[2]),
    );
    if (!question) throw makeError(config, 404, "Không tìm thấy câu hỏi");
    if (questionMatch[1]) {
      question.answer = String(body.answer);
      question.answeredAt ??= nowIso();
    } else {
      question.isHidden = Boolean(body.isHidden);
    }
    writeState(state);
    return makeResponse(config, question);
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

  // --- UNLOCK REQUESTS ---
  const unlockRequests = (state.unlockRequests ??= []); // Newest first.
  const askMatch = path.match(/^\/owner\/location\/(\d+)\/unlock-requests$/);
  if (method === "post" && askMatch) {
    const locationId = Number(askMatch[1]);
    if (!state.locations.find(({ id }) => id === locationId)?.isLocked) {
      throw makeError(config, 409, "Địa điểm này không bị khóa");
    }
    if (unlockRequests.some((item) => item.locationId === locationId && item.status === "PENDING")) {
      throw makeError(config, 409, "Bạn đã gửi yêu cầu mở khóa. Vui lòng đợi Quản trị viên xử lý.");
    }
    const created: CmsMockUnlockRequest = {
      id: unlockRequests.length + 1,
      locationId,
      message: String(body.message),
      status: "PENDING",
      rejectReason: null,
      createdAt: nowIso(),
      decidedAt: null,
    };
    unlockRequests.unshift(created);
    addMockNotification(state, {
      userId: ADMIN_USER.id,
      type: "LOCATION_UNLOCK_REQUESTED",
      title: "Yêu cầu mở khóa địa điểm",
      message: created.message,
    });
    writeState(state);
    return makeResponse(config, created, 201);
  }
  if (method === "get" && path === "/admin/location-unlock-requests") {
    const rows = unlockRequests.flatMap(({ locationId, ...item }) => {
      const location = state.locations.find(({ id }) => id === locationId);
      if (!location) return [];
      const owner = state.owners.find(({ id }) => id === location.ownerId);
      const { id, name, isLocked, lockReason = null, lockedAt = null } = location;
      return {
        ...item,
        location: { id, name, isLocked, lockReason, lockedAt },
        owner: {
          id: location.ownerId,
          fullName: owner?.profile.fullName ?? null,
          email: owner?.email ?? null,
          phoneNumber: owner?.profile.phoneNumber ?? null,
        },
      };
    });
    const shown = rows.filter(
      ({ status, location, owner }) =>
        (!params.status || status === params.status) &&
        matches(location.name, owner.fullName ?? "", owner.email ?? ""),
    );
    return makeResponse(config, {
      ...paginate(params.status === "PENDING" ? shown.reverse() : shown),
      pendingCount: rows.filter(({ status }) => status === "PENDING").length,
    });
  }
  const rejectMatch = path.match(/^\/admin\/location-unlock-requests\/(\d+)\/reject$/);
  if (method === "patch" && rejectMatch) {
    const item = unlockRequests.find(({ id }) => id === Number(rejectMatch[1]));
    if (!item) throw makeError(config, 404, "Không tìm thấy yêu cầu mở khóa");
    if (item.status !== "PENDING") throw makeError(config, 409, "Yêu cầu này đã được xử lý");
    Object.assign(item, {
      status: "REJECTED",
      rejectReason: String(body.reason),
      decidedAt: nowIso(),
    });
    addMockNotification(state, {
      userId: state.locations.find(({ id }) => id === item.locationId)?.ownerId ?? 0,
      type: "LOCATION_UNLOCK_REJECTED",
      title: "Yêu cầu mở khóa bị từ chối",
      message: String(body.reason),
    });
    writeState(state);
    return makeResponse(config, item);
  }

  // --- LOCATIONS ---
  if (method === "get" && (path === "/owner/location" || path === "/admin/locations" || path === "/locations")) {
    let filtered = [...state.locations];
    const keyword = String(params.keyword || "").trim().toLowerCase();
    const locationTypeId = params.locationTypeId ? Number(params.locationTypeId) : undefined;
    const status = String(params.status || "").trim().toLowerCase();
    if (keyword) {
      filtered = filtered.filter(
        (loc) =>
          loc.name.toLowerCase().includes(keyword) ||
          loc.address.fullAddress.toLowerCase().includes(keyword),
      );
    }
    if (locationTypeId) {
      filtered = filtered.filter((loc) => loc.type.id === locationTypeId);
    }
    if (status) {
      filtered = filtered.filter((loc) => loc.status === status);
    } else if (path === "/locations") {
      filtered = filtered.filter((loc) => loc.status !== "locked");
    }
    return makeResponse(config, {
      data: filtered.map((loc) => ({
        maxGuestCount: 2,
        ...loc,
        thumbnailMedia: loc.media?.find(({ type }) => type !== "video") ?? null,
      })),
      meta: { page: 1, limit: 20, total: filtered.length, totalPages: 1 },
    });
  }
  const locationDetailMatch = path.match(/^\/(?:locations|owner\/location|admin\/locations)\/(\d+)$/);
  if (method === "get" && locationDetailMatch) {
    const found = state.locations.find(
      (loc) => loc.id === Number(locationDetailMatch[1]),
    );
    const lockedAt = found?.lockedAt ?? null;
    return makeResponse(config, {
      ...found,
      lockReason: found?.lockReason ?? null,
      lockedAt,
      unlockRequest:
        (found?.isLocked &&
          unlockRequests.find(
            (item) =>
              item.locationId === found.id && (!lockedAt || item.createdAt >= lockedAt),
          )) ||
        null,
      media: (found?.media ?? []).map((item, index) => ({ id: index + 1, ...item })),
      services: (found?.services ?? []).map((service) => ({
        isActive: true,
        ...service,
        name: state.services.find(({ id }) => id === service.serviceId)?.name ?? "",
      })),
    });
  }
  if (method === "post" && path === "/owner/location") {
    const created: CmsMockLocation = {
      id: Date.now(),
      name: String(body.name || "Địa điểm mới"),
      description: String(body.description || ""),
      ownerId: state.currentUser.id,
      price: Number(body.nightlyPrice ?? body.price ?? 850000),
      priceUnit: "đêm",
      hourlyPrice: Number(body.hourlyPrice ?? 200000),
      nightlyPrice: Number(body.nightlyPrice ?? body.price ?? 850000),
      minHours: Number(body.minHours ?? 2),
      bufferMinutes: Number(body.bufferMinutes ?? 30),
      area: Number(body.area ?? 40),
      quantity: Number(body.quantity ?? 1),
      maxGuestCount: Number(body.maxGuestCount ?? 2),
      media: body.media as CmsMockLocation["media"],
      services: body.services as CmsMockLocation["services"],
      averageRating: 5,
      status: "pending",
      isActive: false,
      isLocked: false,
      createdAt: nowIso(),
      address: {
        id: Date.now() + 1,
        fullAddress: String(body.fullAddress || "Hà Nội, Việt Nam"),
        province: String(body.province || "Hà Nội"),
        district: String(body.district || "Hoàn Kiếm"),
        country: "Việt Nam",
        region: "Miền Bắc",
        lat: 21.0285,
        lng: 105.8542,
      },
      type: state.categories[0]
        ? { id: state.categories[0].id, name: state.categories[0].name, code: state.categories[0].code }
        : { id: 1, name: "Khách sạn Boutique", code: "HOTEL" },
      thumbnailMedia: null,
    };
    state.locations = [created, ...state.locations];
    writeState(state);
    return makeResponse(config, created, 201);
  }
  const upcomingMatch = path.match(/^\/admin\/locations\/(\d+)\/upcoming-bookings$/);
  if (method === "get" && upcomingMatch) {
    const paid = (booking: MockBooking) => booking.paymentStatus === "PAID";
    const upcoming = upcomingOf(state.bookings, Number(upcomingMatch[1]));
    return makeResponse(config, {
      count: upcoming.length,
      paidCount: upcoming.filter(paid).length,
      depositTotal: upcoming
        .filter(paid)
        .reduce((total, { depositAmount }) => total + Number(depositAmount), 0),
    });
  }
  const locationStatusMatch = path.match(/^\/(?:admin\/locations|owner\/location|locations)\/(\d+)\/status$/);
  if (method === "patch" && locationStatusMatch) {
    const id = Number(locationStatusMatch[1]);
    const nextStatus =
      typeof body.isLocked === "boolean"
        ? body.isLocked
          ? "locked"
          : "hidden"
        : String(body.status || "active").toLowerCase();
    state.locations = state.locations.map((loc) =>
      loc.id === id
        ? {
            ...loc,
            status: nextStatus as CmsMockLocation["status"],
            isActive: nextStatus === "active",
            isLocked: nextStatus === "locked",
            lockReason:
              nextStatus === "locked"
                ? (loc.lockReason ?? String(body.lockReason ?? ""))
                : null,
            lockedAt: nextStatus === "locked" ? (loc.lockedAt ?? nowIso()) : null,
          }
        : loc,
    );
    if (nextStatus !== "locked") {
      unlockRequests
        .filter((item) => item.locationId === id && item.status === "PENDING")
        .forEach((item) =>
          Object.assign(item, { status: "APPROVED", decidedAt: nowIso() }),
        );
    }
    const upcoming = upcomingOf(state.bookings, id);
    if (body.cancelBookings) {
      upcoming.forEach((booking) => cancelMockBooking(booking, body.lockReason));
    }
    writeState(state);
    return makeResponse(config, {
      id: String(id),
      status: nextStatus,
      isLocked: nextStatus === "locked",
      ...(body.cancelBookings
        ? { bookings: { cancelled: upcoming.length, failed: [], remaining: 0 } }
        : {}),
    });
  }
  const locationMatch = path.match(/^\/owner\/location\/(\d+)$/);
  if (method === "patch" && locationMatch) {
    const id = Number(locationMatch[1]);
    if (body.isActive === true && state.locations.find((loc) => loc.id === id)?.isLocked) {
      throw makeError(config, 403, "Địa điểm đang bị quản trị viên khóa");
    }
    state.locations = state.locations.map((loc) => {
      if (loc.id !== id) return loc;
      const nextType = body.locationTypeId
        ? state.categories.find((c) => c.id === Number(body.locationTypeId))
        : undefined;
      return {
        ...loc,
        ...body,
        ...(typeof body.isActive === "boolean" && !loc.isLocked
          ? { status: body.isActive ? "active" : "hidden" }
          : {}),
        address: body.address
          ? { ...loc.address, ...(body.address as Record<string, unknown>) }
          : loc.address,
        type: nextType
          ? { id: nextType.id, name: nextType.name, code: nextType.code }
          : loc.type,
      };
    });
    writeState(state);
    return makeResponse(config, state.locations.find((loc) => loc.id === id) ?? {});
  }

  // --- OWNERS ---
  if (method === "get" && path === "/admin/owners") {
    // Someone who lost the role is off the list until they apply again.
    let filtered = state.owners.filter((owner) => owner.ownerRequestStatus !== 0);
    const keyword = String(params.keyword || "").trim().toLowerCase();
    const status = String(params.status || "").trim().toLowerCase();
    if (keyword) {
      filtered = filtered.filter(
        (owner) =>
          owner.email.toLowerCase().includes(keyword) ||
          owner.profile.fullName.toLowerCase().includes(keyword) ||
          owner.profile.phoneNumber.includes(keyword),
      );
    }
    if (status === "pending") {
      filtered = filtered.filter((owner) => owner.ownerRequestStatus === 1);
    } else if (status === "approved") {
      filtered = filtered.filter((owner) => owner.ownerRequestStatus === 2);
    } else if (status === "rejected") {
      filtered = filtered.filter((owner) => owner.ownerRequestStatus === 3);
    }
    return makeResponse(config, {
      data: filtered,
      meta: { page: 1, limit: 20, total: filtered.length, totalPages: 1 },
    });
  }
  const ownerStatusMatch = path.match(/^\/admin\/owners\/(\d+)\/status$/);
  if (method === "patch" && ownerStatusMatch) {
    const id = Number(ownerStatusMatch[1]);
    const nextStatus = String(body.status || "approved").toLowerCase();
    const statusCode = nextStatus === "rejected" ? 3 : 2;
    state.owners = state.owners.map((owner) =>
      owner.id === id
        ? { ...owner, ownerRequestStatus: statusCode, updatedAt: nowIso() }
        : owner,
    );
    writeState(state);
    return makeResponse(config, state.owners.find((owner) => owner.id === id) ?? {});
  }

  const revocationMatch = path.match(/^\/admin\/owners\/(\d+)\/(revocation|revoke)$/);
  if (revocationMatch) {
    const id = Number(revocationMatch[1]);
    const owner = state.owners.find((item) => item.id === id);
    if (!owner) throw makeError(config, 404, "Không tìm thấy người dùng");
    if (owner.userRole !== 1 || owner.ownerRequestStatus !== 2) {
      throw makeError(config, 400, "Tài khoản này không phải Chủ cơ sở");
    }
    const places = state.locations.filter(({ ownerId }) => ownerId === id);
    const placeIds = places.map((place) => place.id);
    const total = (rows: CmsMockPayout[]) => ({
      count: rows.length,
      amount: rows.reduce((sum, { amount }) => sum + amount, 0),
    });
    const payouts = state.payouts.filter(({ ownerId }) => ownerId === id);
    const unpaid = payouts.filter(isWaiting);
    const hasAccount = Boolean(state.bankAccounts[id]);
    const openBookings = state.bookings.filter(
      ({ locationId, status, noShowState }) =>
        placeIds.includes(Number(locationId)) &&
        (["PENDING", "CONFIRMED", "CHECKED_IN"].includes(String(status)) ||
          (status === "NO_SHOW" && noShowState !== "CLOSED")),
    ).length;
    const processingPayouts = total(payouts.filter(({ status }) => status === "PROCESSING"));
    const payablePayouts = total(hasAccount ? unpaid : []);
    const preview = {
      canRevoke: !openBookings && !processingPayouts.count && !payablePayouts.count,
      openBookings,
      processingPayouts,
      payablePayouts,
      payoutsWithoutAccount: total(hasAccount ? [] : unpaid),
      activeLocations: places.filter(({ isActive }) => isActive).length,
    };
    if (method === "get" && revocationMatch[2] === "revocation") {
      return makeResponse(config, preview);
    }
    if (method === "post" && revocationMatch[2] === "revoke") {
      if (!preview.canRevoke) {
        throw makeError(config, 409, "Chưa thể gỡ vai trò: còn đơn hoặc khoản chi trả chưa xong.");
      }
      Object.assign(owner, { userRole: 2, ownerRequestStatus: 0, updatedAt: nowIso() });
      const user = state.users.find((item) => item.id === id);
      if (user) user.userRole = 2;
      for (const place of places) {
        place.isActive = false;
        if (!place.isLocked) place.status = "hidden";
      }
      for (const item of unlockRequests) {
        if (placeIds.includes(item.locationId) && item.status === "PENDING") {
          Object.assign(item, {
            status: "REJECTED",
            rejectReason: "Vai trò Chủ cơ sở đã bị gỡ.",
            decidedAt: nowIso(),
          });
        }
      }
      writeState(state);
      return makeResponse(config, {
        id,
        userRole: 2,
        hiddenLocations: preview.activeLocations,
      });
    }
  }

  // --- USERS ---
  if (method === "get" && path === "/admin/account-unlock-requests") {
    const rows = accountRequests.flatMap(({ userId, ...item }) => {
      const user = state.users.find(({ id }) => id === userId);
      if (!user) return [];
      return {
        ...item,
        user: {
          ...user,
          status: user.status === "LOCKED" ? 2 : 0,
          lockReason: user.lockReason ?? null,
          lockedAt: user.lockedAt ?? null,
        },
      };
    });
    const shown = rows.filter(
      ({ status, user }) =>
        (!params.status || status === params.status) &&
        matches(...Object.values(user).map(String)),
    );
    return makeResponse(config, {
      ...paginate(params.status === "PENDING" ? shown.reverse() : shown),
      pendingCount: rows.filter(({ status }) => status === "PENDING").length,
    });
  }
  const accountRejectMatch = path.match(/^\/admin\/account-unlock-requests\/(\d+)\/reject$/);
  if (method === "patch" && accountRejectMatch) {
    const item = accountRequests.find(({ id }) => id === Number(accountRejectMatch[1]));
    if (!item) throw makeError(config, 404, "Không tìm thấy yêu cầu mở khóa");
    if (item.status !== "PENDING") throw makeError(config, 409, "Yêu cầu này đã được xử lý");
    Object.assign(item, {
      status: "REJECTED",
      rejectReason: String(body.reason),
      decidedAt: nowIso(),
    });
    writeState(state);
    return makeResponse(config, item);
  }
  const userStatusMatch = path.match(/^\/admin\/users\/(\d+)\/status$/);
  if (method === "patch" && userStatusMatch) {
    const userId = Number(userStatusMatch[1]);
    const isLocked = Number(body.status) === 2;
    // The sample users page has a person who is missing here.
    const user = state.users.find(({ id }) => id === userId);
    if (user) {
      Object.assign(user, {
        status: isLocked ? "LOCKED" : "ACTIVE",
        lockReason: isLocked ? String(body.reason) : null,
        lockedAt: isLocked ? nowIso() : null,
      });
    }
    for (const item of accountRequests) {
      if (!isLocked && item.userId === userId && item.status === "PENDING") {
        Object.assign(item, { status: "APPROVED", decidedAt: nowIso() });
      }
    }
    writeState(state);
    return makeResponse(config, { id: userId, status: isLocked ? 2 : 0 });
  }
  if (method === "get" && path === "/admin/users") {
    return makeResponse(config, {
      data: state.users,
      meta: { page: 1, limit: 20, total: state.users.length, totalPages: 1 },
    });
  }

  // --- REVIEWS ---
  const reviewsByLocationMatch = path.match(/^\/location-reviews\/location\/(\d+)$/);
  if (method === "get" && reviewsByLocationMatch) {
    const locationId = Number(reviewsByLocationMatch[1]);
    const items = state.reviews.filter((r) => r.locationId === locationId);
    const avg = items.length
      ? Number((items.reduce((sum, r) => sum + r.rating, 0) / items.length).toFixed(2))
      : 0;
    return makeResponse(config, {
      items,
      data: items,
      total: items.length,
      averageRating: avg,
    });
  }
  if (method === "get" && path.startsWith("/location-reviews")) {
    return makeResponse(config, {
      items: state.reviews,
      data: state.reviews,
      total: state.reviews.length,
      averageRating: 4.2,
    });
  }
  const reviewReplyMatch = path.match(/^\/location-reviews\/(\d+)\/reply$/);
  if (method === "patch" && reviewReplyMatch) {
    const id = Number(reviewReplyMatch[1]);
    state.reviews = state.reviews.map((r) =>
      r.id === id ? { ...r, ownerReply: String(body.ownerReply ?? "") } : r,
    );
    writeState(state);
    return makeResponse(config, state.reviews.find((r) => r.id === id) ?? {});
  }
  const reviewVisibilityMatch = path.match(/^\/location-reviews\/(\d+)\/visibility$/);
  if (method === "patch" && reviewVisibilityMatch) {
    const id = Number(reviewVisibilityMatch[1]);
    state.reviews = state.reviews.map((r) =>
      r.id === id ? { ...r, isHidden: Boolean(body.isHidden) } : r,
    );
    writeState(state);
    return makeResponse(config, state.reviews.find((r) => r.id === id) ?? {});
  }

  // --- BOOKINGS ---
  const bookingActionMatch = path.match(
    /^\/admin\/bookings\/(\d+)\/(cancel|no-show-decision)$/,
  );
  if (method === "post" && bookingActionMatch) {
    const booking = state.bookings.find(({ id }) => id === Number(bookingActionMatch[1]));
    if (!booking) throw makeError(config, 404, "Không tìm thấy đơn đặt phòng");
    if (bookingActionMatch[2] === "cancel") {
      const refundAmount = toAdminBooking(booking).depositAmount;
      cancelMockBooking(booking, body.reason);
      writeState(state);
      return makeResponse(config, {
        bookingCode: booking.bookingCode,
        bookingStatus: 3,
        refundAmount,
        refundRequestId: null,
      });
    }
    Object.assign(
      booking,
      body.guestStayed
        ? { status: "COMPLETED", noShowState: null }
        : { noShowState: "CLOSED" },
    );
    writeState(state);
    return makeResponse(config, {
      id: booking.id,
      status: BOOKING_STATUSES.indexOf(String(booking.status)),
      noShowState: booking.noShowState,
    });
  }
  if (method === "get" && path === "/admin/bookings") {
    const all = state.bookings.map(toAdminBooking);
    const search = String(params.search ?? "").toLowerCase();
    const key = params.sortBy === "amount" ? "totalAmount" : "createdAt";
    const direction = params.sortOrder === "ASC" ? 1 : -1;
    const rows = all
      .filter(
        (row) =>
          (params.status === undefined || row.status === Number(params.status)) &&
          (!params.noShowState || row.noShowState === params.noShowState) &&
          `${row.bookingCode} ${row.guest.fullName} ${row.guest.email} ${row.owner.fullName}`
            .toLowerCase()
            .includes(search),
      )
      .sort((a, b) => ((a[key] as string) > (b[key] as string) ? direction : -direction));
    const page = Number(params.page ?? 1);
    const limit = Number(params.limit ?? 10);
    return makeResponse(config, {
      data: rows.slice((page - 1) * limit, page * limit),
      meta: {
        page,
        limit,
        total: rows.length,
        totalPages: Math.max(1, Math.ceil(rows.length / limit)),
        disputedCount: all.filter(({ noShowState }) => noShowState === "DISPUTED").length,
      },
    });
  }
  if (method === "get" && path === "/owner/bookings") {
    return makeResponse(config, {
      data: state.bookings.map((booking) => ({ ...booking, arrivalNote: undefined })),
      meta: { total: state.bookings.length },
    });
  }

  return makeResponse(config, { data: [], message: "OK (Mock)" });
};
