import type { RefundRow, RefundStatus } from "./api";

export const refundStatus: Record<
  RefundStatus,
  { label: string; color: string }
> = {
  PENDING: { label: "Chờ xử lý", color: "gold" },
  PROCESSING: { label: "Đang chuyển tự động", color: "blue" },
  MANUAL: { label: "Đang chuyển tay", color: "blue" },
  FAILED: { label: "Chuyển lỗi", color: "red" },
  NEEDS_BANK_INFO: { label: "Chờ khách cập nhật tài khoản", color: "orange" },
  COMPLETED: { label: "Đã hoàn tiền", color: "green" },
  REJECTED: { label: "Từ chối", color: "default" },
  CANCELLED: { label: "Đã hủy", color: "default" },
};

export const customerName = (refund: RefundRow) =>
  refund.userFullName || refund.userEmail || `Khách #${refund.userId}`;

/** The actions an admin may take on a refund in its current status. */
export const refundActions = ({
  status,
  accountNumber,
}: Pick<RefundRow, "status" | "accountNumber">) => {
  const waiting = status === "PENDING" || status === "FAILED";
  const askedGuest = status === "NEEDS_BANK_INFO";
  const hasAccount = Boolean(accountNumber);

  return {
    approve: waiting && hasAccount,
    // The API also lets a refund waiting for the guest be claimed, but the
    // account it still holds is the one in doubt: withdraw the request first.
    claim: waiting && hasAccount,
    requestBankUpdate: waiting,
    cancelBankUpdate: askedGuest && hasAccount,
    reject: waiting || askedGuest,
    settle: status === "MANUAL",
  };
};
