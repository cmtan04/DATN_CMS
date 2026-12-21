import type { RecordStatus } from '../types'

export const statusLabel: Record<RecordStatus, string> = {
  active: 'Đang hoạt động',
  pending: 'Chờ xử lý',
  hidden: 'Đã ẩn',
  locked: 'Đã khóa',
  confirmed: 'Đã xác nhận',
  checked_in: 'Đã check-in',
  cancelled: 'Đã hủy',
  completed: 'Hoàn tất',
  processing: 'Đang xử lý',
  failed: 'Thất bại',
  open: 'Mới mở',
  in_review: 'Đang xem xét',
  resolved: 'Đã xử lý',
  rejected: 'Từ chối',
}

export const statusColor: Record<RecordStatus, string> = {
  active: 'green',
  pending: 'gold',
  hidden: 'default',
  locked: 'red',
  confirmed: 'blue',
  checked_in: 'cyan',
  cancelled: 'red',
  completed: 'green',
  processing: 'cyan',
  failed: 'red',
  open: 'orange',
  in_review: 'purple',
  resolved: 'green',
  rejected: 'red',
}

export const formatCurrency = (value: number) =>
  new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(value)
