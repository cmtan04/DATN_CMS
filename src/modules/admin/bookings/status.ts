import { formatCurrency, statusColor, statusLabel } from "@shared/utils";
import type { AdminBookingRow } from "./api";

/** In the order of the API's status numbers; `value` is used in the URL. */
export const bookingStatuses = [
  { value: "created", label: "Mới tạo", color: "default" },
  { value: "pending", label: "Chờ thanh toán", color: statusColor.pending },
  { value: "confirmed", label: statusLabel.confirmed, color: statusColor.confirmed },
  { value: "cancelled", label: statusLabel.cancelled, color: statusColor.cancelled },
  { value: "completed", label: statusLabel.completed, color: statusColor.completed },
  { value: "checked_in", label: statusLabel.checked_in, color: statusColor.checked_in },
  { value: "no_show", label: statusLabel.no_show, color: statusColor.no_show },
];

export const CHECKED_IN = 5;
const NO_SHOW = 6;

export const statusOf = (status: number) =>
  bookingStatuses[status] ?? { value: "", label: `#${status}`, color: "default" };

/** The number the API filters by, or undefined for no filter. */
export const toApiStatus = (value?: string) => {
  const index = bookingStatuses.findIndex((status) => status.value === value);
  return index < 0 ? undefined : index;
};

export const bookingActions = ({
  status,
  noShowState,
}: Pick<AdminBookingRow, "status" | "noShowState">) => ({
  cancel:
    [0, 1, 2, CHECKED_IN].includes(status) ||
    (status === NO_SHOW && noShowState !== "CLOSED"),
  decide: status === NO_SHOW && noShowState === "DISPUTED",
});

export const guestName = ({ guest }: AdminBookingRow) =>
  guest.fullName || guest.email || `Khách #${guest.id}`;

export const locationName = ({ location }: AdminBookingRow) =>
  location.name || `Địa điểm #${location.id}`;

export const ownerName = ({ owner }: AdminBookingRow) =>
  owner.fullName || (owner.id ? `Chủ cơ sở #${owner.id}` : "-");

/** The part of a deposit an owner gets for a guest who did not come. */
export const ownerShare = (deposit: number) => formatCurrency(Math.floor(deposit / 2));
