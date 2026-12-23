/** The reason the API gave, or `fallback` when it gave none. */
export const extractApiError = (error: unknown, fallback: string): string => {
  const msg = (
    error as { response?: { data?: { message?: string | string[] } } }
  )?.response?.data?.message;
  if (Array.isArray(msg) && msg.length > 0) return msg.join(", ");
  if (typeof msg === "string" && msg.trim()) return msg;
  return fallback;
};
