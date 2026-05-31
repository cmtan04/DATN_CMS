export type UserRole = 'admin' | 'host'

export type RecordStatus =
  | 'active'
  | 'pending'
  | 'hidden'
  | 'locked'
  | 'confirmed'
  | 'cancelled'
  | 'completed'
  | 'processing'
  | 'failed'
  | 'open'
  | 'in_review'
  | 'resolved'
  | 'rejected'

export type CmsSection =
  | 'hosts'
  | 'rooms'
  | 'users'
  | 'bookings'
  | 'calendar'
  | 'customers'
  | 'revenue'
  | 'payments'
  | 'refunds'
  | 'payouts'
  | 'complaints'
  | 'moderation'
  | 'audit-logs'
  | 'settings'
  | 'notifications'

export interface Account {
  id: string
  email: string
  password: string
  name: string
  role: UserRole
  hostId?: string
}

export interface AuthUser {
  id: string
  email: string
  name: string
  role: UserRole
  hostId?: string
}

export interface CmsRecord {
  id: string
  title: string
  subtitle: string
  owner: string
  status: RecordStatus
  amount?: number
  date: string
  hostId?: string
  thumbnailUrl?: string
  statusReadonly?: boolean
}

export interface DashboardMetric {
  label: string
  value: string
  trend: string
  tone: 'blue' | 'green' | 'orange' | 'red'
}

export interface DashboardTrendPoint {
  date: string
  bookings: number
  revenue: number
}

export interface DashboardStatusPoint {
  status: RecordStatus
  label: string
  value: number
}

export interface DashboardData {
  metrics: DashboardMetric[]
  trendSeries: DashboardTrendPoint[]
  statusBreakdown: DashboardStatusPoint[]
  recentRecords: CmsRecord[]
}

export interface ReportTrendPoint {
  date: string
  bookings: number
  revenue: number
  occupancy: number
}

export interface ReportStatusPoint {
  status: RecordStatus
  label: string
  value: number
}

export interface TopRoomReport {
  roomId: string
  roomName: string
  bookings: number
  revenue: number
}

export interface ReportCustomerPoint {
  customerId: string
  customerName: string
  bookings: number
  revenue: number
  lastBookingDate: string
}

export interface ReportData {
  metrics: DashboardMetric[]
  trendSeries: ReportTrendPoint[]
  statusBreakdown: ReportStatusPoint[]
  topRooms: TopRoomReport[]
  recentCustomers: ReportCustomerPoint[]
}

export interface SectionMeta {
  key: CmsSection
  title: string
  description: string
  primaryAction?: string
  statusOptions: RecordStatus[]
}

export interface ListRecordsParams {
  section: CmsSection
  role: UserRole
  hostId?: string
  search?: string
  status?: RecordStatus
}
