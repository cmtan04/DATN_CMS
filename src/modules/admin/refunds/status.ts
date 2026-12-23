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
    // A refund waiting for the guest may hold an account in doubt: withdraw
    // the request first. Without any account the guest is asked directly.
    claim: hasAccount ? waiting : askedGuest,
    requestBankUpdate: waiting,
    cancelBankUpdate: askedGuest && hasAccount,
    // Only refunds the guest is owed in full start without an account, and the
    // API never lets those be rejected.
    reject: waiting || (askedGuest && hasAccount),
    settle: status === "MANUAL",
  };
};
