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
  no_show: 'Không đến',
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
  no_show: 'volcano',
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

/** Short money labels for chart axes: 1.5tr, 37.5k, 500đ. */
export const formatAxisMoney = (value: number) => {
  const size = Math.abs(value)
  if (size >= 1_000_000) return `${+(value / 1_000_000).toFixed(1)}tr`
  if (size >= 1_000) return `${+(value / 1_000).toFixed(1)}k`
  return value === 0 ? '0' : `${value}đ`
}
