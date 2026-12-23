import type { NoShowState } from "../utils/noShow";

export type UserRole = "admin" | "owner";

export type BookingType = "HOURLY" | "NIGHTLY";

export type RecordStatus =
  | "active"
  | "pending"
  | "hidden"
  | "locked"
  | "confirmed"
  | "checked_in"
  | "cancelled"
  | "completed"
  | "no_show"
  | "processing"
  | "failed"
  | "open"
  | "in_review"
  | "resolved"
  | "rejected";

export type CmsSection =
  | "owners"
  | "locations"
  | "users"
  | "bookings"
  | "calendar"
  | "customers"
  | "reviews"
  | "revenue"
  | "payments"
  | "refunds"
  | "categories"
  | "payouts"
  | "complaints"
  | "moderation"
  | "audit-logs"
  | "settings"
  | "notifications";

export interface Account {
  id: string;
  email: string;
  password: string;
  name: string;
  role: UserRole;
  ownerId?: string;
}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  ownerId?: string;
}

export interface LocationRecord {
  id: string;
  title: string;
  subtitle: string;
  owner: string;
  /** Contact of the guest, or when it opens. */
  contact?: string;
  status: RecordStatus;
  amount?: number;
  description?: string | null;
  priceUnit?: string;
  area?: number;
  quantity?: number;
  maxGuestCount?: number;
  hourlyPrice?: number | null;
  nightlyPrice?: number | null;
  minHours?: number;
  bufferMinutes?: number;
  locationTypeId?: number;
  address?: {
    fullAddress?: string;
    province?: string;
    district?: string;
    country?: string;
    lat?: number;
    lng?: number;
  } | null;
  bookingType?: BookingType;
  noShowState?: NoShowState | null;
  /** The owner may still report that the guest did not come. */
  canReportNoShow?: boolean;
  cancelledByAdmin?: boolean;
  cancelReason?: string | null;
  startTime?: string;
  endTime?: string;
  locationName?: string;
  date: string;
  ownerId?: string;
  thumbnailUrl?: string;
  statusReadonly?: boolean;
  availableStatuses?: RecordStatus[];
}

export interface NotificationItem {
  id: number;
  title: string;
  message: string;
  type: string;
  userId: number;
  isRead: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationList {
  items: NotificationItem[];
  unreadCount: number;
}

export interface DashboardMetric {
  label: string;
  value: string;
  trend: string;
  tone: "blue" | "green" | "orange" | "red";
}

export interface DashboardTrendPoint {
  date: string;
  bookings: number;
  revenue: number;
}

export interface DashboardStatusPoint {
  status: RecordStatus;
  label: string;
  value: number;
}

export interface DashboardData {
  metrics: DashboardMetric[];
  trendSeries: DashboardTrendPoint[];
  statusBreakdown: DashboardStatusPoint[];
  recentRecords: LocationRecord[];
}

export interface ReportTrendPoint {
  date: string;
  bookings: number;
  revenue: number;
  occupancy: number;
}

export interface ReportStatusPoint {
  status: RecordStatus;
  label: string;
  value: number;
}

export interface TopLocationReport {
  locationId: string;
  locationName: string;
  bookings: number;
  revenue: number;
}

export interface ReportCustomerPoint {
  customerId: string;
  customerName: string;
  bookings: number;
  revenue: number;
  lastBookingDate: string;
}

export interface ReportData {
  metrics: DashboardMetric[];
  trendSeries: ReportTrendPoint[];
  statusBreakdown: ReportStatusPoint[];
  topLocations: TopLocationReport[];
  recentCustomers: ReportCustomerPoint[];
}

export type SortOrder = "ASC" | "DESC";

export interface BasePaginationParams {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: SortOrder;
}

export interface PaginatedMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginatedMeta;
}

export interface SectionMeta {
  key: CmsSection;
  title: string;
  description: string;
  primaryAction?: string;
  statusOptions: RecordStatus[];
}

export interface ListRecordsParams extends BasePaginationParams {
  section: CmsSection;
  role: UserRole;
  ownerId?: string;
  search?: string;
  status?: RecordStatus;
  bookingType?: BookingType;
  locationTypeId: string;
}
