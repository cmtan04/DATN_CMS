import type { AdminPayoutRow } from "./api";

const statuses = {
  PENDING: { label: "Chờ chi", color: "gold" },
  AUTOMATIC: { label: "Đang chuyển tự động", color: "blue" },
  MANUAL: { label: "Đang chuyển tay", color: "blue" },
  FAILED: { label: "Chuyển lỗi", color: "red" },
  PAID: { label: "Đã chi", color: "green" },
};

export const payoutStatus = ({
  status,
  automatic,
}: Pick<AdminPayoutRow, "status" | "automatic">) =>
  status === "PROCESSING"
    ? statuses[automatic ? "AUTOMATIC" : "MANUAL"]
    : statuses[status];

export const payoutStatusOptions = [
  { value: "PENDING", label: "Chờ chi" },
  { value: "PROCESSING", label: "Đang chuyển" },
  { value: "FAILED", label: "Chuyển lỗi" },
  { value: "PAID", label: "Đã chi" },
];

export const payoutSource = {
  CANCELLATION: "Phí hủy phòng",
  NO_SHOW: "Khách không đến",
};

export const ownerName = (payout: AdminPayoutRow) =>
  payout.ownerName || payout.ownerEmail || `Chủ cơ sở #${payout.ownerId}`;

export const isAutomaticTransfer = (payout: AdminPayoutRow) =>
  payout.status === "PROCESSING" && payout.automatic;
