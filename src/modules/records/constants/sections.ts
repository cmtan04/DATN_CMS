import type { CmsSection, SectionMeta } from '../../../shared/types'

export const sectionMeta: Record<CmsSection, SectionMeta> = {
  hosts: {
    key: 'hosts',
    title: 'Quản lý chủ phòng',
    description: 'Duyệt, khóa và theo dõi hiệu suất của chủ phòng.',
    primaryAction: 'Thêm chủ phòng',
    statusOptions: ['pending', 'active', 'locked'],
  },
  rooms: {
    key: 'rooms',
    title: 'Quản lý phòng',
    description: 'Theo dõi trạng thái phòng, kiểm duyệt và khả năng hiển thị.',
    primaryAction: 'Thêm phòng',
    statusOptions: ['pending', 'active', 'hidden', 'locked'],
  },
  users: {
    key: 'users',
    title: 'Quản lý người dùng',
    description: 'Quản lý tài khoản khách đặt phòng và trạng thái hoạt động.',
    primaryAction: 'Thêm người dùng',
    statusOptions: ['active', 'locked'],
  },
  bookings: {
    key: 'bookings',
    title: 'Quản lý đặt phòng',
    description: 'Xác nhận, hủy và hoàn tất các lượt đặt phòng.',
    statusOptions: ['pending', 'confirmed', 'cancelled', 'completed'],
  },
  calendar: {
    key: 'calendar',
    title: 'Lịch phòng',
    description: 'Theo dõi lịch nhận phòng, trả phòng và phòng đang bận.',
    statusOptions: ['confirmed', 'completed', 'cancelled'],
  },
  customers: {
    key: 'customers',
    title: 'Khách hàng',
    description: 'Danh sách khách đã đặt phòng và lịch sử tương tác.',
    statusOptions: ['active', 'locked'],
  },
  revenue: {
    key: 'revenue',
    title: 'Doanh thu',
    description: 'Theo dõi doanh thu, booking hoàn tất và tăng trưởng.',
    statusOptions: ['completed', 'processing', 'failed'],
  },
  payments: {
    key: 'payments',
    title: 'Thanh toán',
    description: 'Theo dõi giao dịch thanh toán từ khách hàng.',
    statusOptions: ['pending', 'processing', 'completed', 'failed'],
  },
  refunds: {
    key: 'refunds',
    title: 'Hoàn tiền',
    description: 'Xử lý yêu cầu hoàn tiền và trạng thái giao dịch.',
    statusOptions: ['pending', 'processing', 'completed', 'failed'],
  },
  payouts: {
    key: 'payouts',
    title: 'Payout',
    description: 'Theo dõi khoản chi trả cho chủ phòng.',
    statusOptions: ['pending', 'processing', 'completed', 'failed'],
  },
  complaints: {
    key: 'complaints',
    title: 'Khiếu nại',
    description: 'Tiếp nhận, xử lý và kết luận khiếu nại.',
    statusOptions: ['open', 'in_review', 'resolved', 'rejected'],
  },
  moderation: {
    key: 'moderation',
    title: 'Kiểm duyệt',
    description: 'Kiểm duyệt nội dung phòng và thông tin chủ phòng.',
    statusOptions: ['pending', 'active', 'hidden', 'rejected'],
  },
  'audit-logs': {
    key: 'audit-logs',
    title: 'Audit log',
    description: 'Theo dõi các thao tác quan trọng trong hệ thống.',
    statusOptions: ['completed', 'failed'],
  },
  settings: {
    key: 'settings',
    title: 'Cấu hình hệ thống',
    description: 'Quản lý phí nền tảng, chính sách và cấu hình vận hành.',
    statusOptions: ['active', 'pending'],
  },
  notifications: {
    key: 'notifications',
    title: 'Thông báo',
    description: 'Theo dõi thông báo vận hành và nhắc việc quan trọng.',
    statusOptions: ['pending', 'completed'],
  },
}

export const cmsSections = Object.keys(sectionMeta) as CmsSection[]

export const isCmsSection = (value?: string): value is CmsSection =>
  Boolean(value && value in sectionMeta)

export const getSectionMeta = (section: CmsSection) => sectionMeta[section]
