/** The reason the API gave, or `fallback` when it gave none. */
export const extractApiError = (error: unknown, fallback: string): string => {
  const msg = (
    error as { response?: { data?: { message?: string | string[] } } }
  )?.response?.data?.message;
  if (Array.isArray(msg) && msg.length > 0) return msg.join(", ");
  if (typeof msg === "string" && msg.trim()) return msg;
  return fallback;
};

/**
 * True when a write may have been carried out although it failed here: no
 * answer came back, or a proxy or a crash answered in place of the API. The
 * API itself uses 503 with a reason to say that nothing was done.
 */
export const isOutcomeUnknown = (error: unknown): boolean => {
  const response = (error as { response?: { status?: number } } | null)?.response;
  if (!response) return true;
  if ((response.status ?? 0) < 500) return false;
  return !(response.status === 503 && extractApiError(error, ""));
};

/** Like `extractApiError`, for actions on money. */
export const extractMoneyError = (error: unknown, fallback: string): string =>
  isOutcomeUnknown(error)
    ? "Chưa rõ kết quả. Đang tải lại trạng thái, đừng chuyển tiền ngoài hệ thống lúc này."
    : extractApiError(error, fallback);
