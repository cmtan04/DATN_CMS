/** How far a booking whose guest did not come has got. */
export type NoShowState = "WAITING_GUEST" | "DISPUTED" | "CLOSED";

export const noShowStatus: Record<NoShowState, { label: string; color: string }> = {
  WAITING_GUEST: { label: "Chờ khách phản hồi", color: "gold" },
  DISPUTED: { label: "Tranh chấp", color: "orange" },
  CLOSED: { label: "Đã chốt", color: "default" },
};
