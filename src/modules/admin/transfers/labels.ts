import type { SkipReason, Transfer } from "./api";

export const transferStatus: Record<
  Transfer["status"],
  { label: string; color: string }
> = {
  QUEUED: { label: "Đang xếp hàng", color: "blue" },
  SENDING: { label: "Đang chuyển", color: "blue" },
  SENT: { label: "Đang chuyển", color: "blue" },
  SUCCEEDED: { label: "Thành công", color: "green" },
  FAILED: { label: "Lỗi", color: "red" },
};

export const skipReasons: Record<SkipReason, string> = {
  BANK_UNKNOWN: "Chưa xác định ngân hàng, duyệt riêng để chọn",
  BANK_UNSUPPORTED: "Ngân hàng không nhận chuyển khoản",
  ACCOUNT_INVALID: "Số tài khoản không hợp lệ",
  NO_BANK_ACCOUNT: "Chủ cơ sở chưa khai tài khoản",
  NO_SHOW_REVIEW: "Khách không đến, cần xem và duyệt riêng",
};
