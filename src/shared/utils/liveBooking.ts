import dayjs from "dayjs";
import type {
  DashboardMetric,
  DashboardStatusPoint,
  LocationRecord,
  RecordStatus,
  ReportCustomerPoint,
  ReportTrendPoint,
} from "@shared/types";
import { statusLabel } from "./status";

export interface ApiBookingStatusCounts {
  created: number;
  pending_payment: number;
  confirmed: number;
  cancelled: number;
  completed: number;
  checked_in: number;
  no_show: number;
}

export interface ApiReportPoint {
  /** YYYY-MM-DD, or YYYY-MM when the period is grouped by month. */
  date: string;
  revenue: number;
  bookings: number;
  occupancyRate: number;
}

export interface ApiRecentBooking {
  id: number;
  bookingCode: string;
  status: number;
  createdAt: string;
  locationName: string;
  guestName: string | null;
}

export interface ApiCustomer {
  id: number;
  fullName: string | null;
  email: string | null;
  phoneNumber: string | null;
  avatarUrl: string | null;
  status: number | null;
  bookingCount: number;
  totalAmount: number;
  lastBookingAt: string;
}

const BOOKING_STATUS: Record<number, RecordStatus> = {
  0: "pending",
  1: "pending",
  2: "confirmed",
  3: "cancelled",
  4: "completed",
  5: "checked_in",
  6: "no_show",
};

export const RECORD_STATUS_TO_API: Partial<Record<RecordStatus, number>> = {
  pending: 1,
  confirmed: 2,
  cancelled: 3,
  completed: 4,
  checked_in: 5,
  no_show: 6,
};

export const toRecordStatus = (status: number): RecordStatus =>
  BOOKING_STATUS[status] ?? "pending";

/** Slices of the status chart; statuses without bookings are left out. */
export const toStatusBreakdown = (
  counts: ApiBookingStatusCounts,
): DashboardStatusPoint[] => {
  const values: Array<[RecordStatus, number]> = [
    ["confirmed", counts.confirmed],
    ["checked_in", counts.checked_in],
    ["pending", counts.created + counts.pending_payment],
    ["completed", counts.completed],
    ["cancelled", counts.cancelled],
    ["no_show", counts.no_show],
  ];
  return values
    .filter(([, value]) => value > 0)
    .map(([status, value]) => ({ status, label: statusLabel[status], value }));
};

/** Days that have not come yet would only draw a drop to zero. */
export const toTrendSeries = (
  series: ApiReportPoint[],
  today = dayjs().format("YYYY-MM-DD"),
): ReportTrendPoint[] =>
  series
    .filter(({ date }) => date <= today.slice(0, date.length))
    .map(({ date, revenue, bookings, occupancyRate }) => ({
      date: date.split("-").slice(-2).reverse().join("-"),
      revenue,
      bookings,
      occupancy: occupancyRate,
    }));

export const toRecentRecords = (
  bookings: ApiRecentBooking[],
): LocationRecord[] =>
  bookings.map((booking) => ({
    id: String(booking.id),
    title: `${booking.bookingCode} - ${booking.locationName}`,
    subtitle: booking.guestName || "Khách hàng",
    owner: "",
    status: toRecordStatus(booking.status),
    date: booking.createdAt,
  }));

const customerName = (customer: ApiCustomer) =>
  customer.fullName || customer.email || `Khách #${customer.id}`;

export const toReportCustomers = (
  customers: ApiCustomer[],
): ReportCustomerPoint[] =>
  customers.map((customer) => ({
    customerId: String(customer.id),
    customerName: customerName(customer),
    bookings: customer.bookingCount,
    revenue: customer.totalAmount,
    lastBookingDate: dayjs(customer.lastBookingAt).format("DD/MM/YYYY"),
  }));

export const toCustomerRecord = (customer: ApiCustomer): LocationRecord => ({
  id: String(customer.id),
  title: customerName(customer),
  subtitle: `${customer.bookingCount} lượt đặt`,
  owner: customer.phoneNumber || customer.email || "",
  thumbnailUrl: customer.avatarUrl ?? undefined,
  status: customer.status === 2 ? "locked" : "active",
  amount: customer.totalAmount,
  date: customer.lastBookingAt,
});

/** The guest's contact once it is open, otherwise when it opens (if ever). */
export const toContactText = (
  guest: Pick<ApiCustomer, "email" | "phoneNumber">,
  contactOpensAt: string | null,
): string | undefined => {
  const contact = [guest.phoneNumber, guest.email].filter(Boolean).join(" · ");
  if (contact) return contact;
  // Already open but empty: the guest left no contact.
  if (!contactOpensAt || !dayjs(contactOpensAt).isAfter(dayjs())) return undefined;
  return `Liên hệ mở lúc ${dayjs(contactOpensAt).format("HH:mm DD/MM/YYYY")}`;
};

/** The two report cards about bookings made in the period. */
export const toBookingMetrics = (
  counts: ApiBookingStatusCounts,
): DashboardMetric[] => [
  {
    label: "Đơn đặt trong kỳ",
    value: String(Object.values(counts).reduce((sum, n) => sum + n, 0)),
    trend: `${counts.completed} hoàn tất`,
    tone: "orange",
  },
  {
    label: "Đơn đã hủy",
    value: String(counts.cancelled),
    trend: `${counts.no_show} không đến`,
    tone: "red",
  },
];
