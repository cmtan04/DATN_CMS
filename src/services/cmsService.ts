import { accounts, records, sectionMeta } from './fixtures'
import type {
  Account,
  AuthUser,
  CmsRecord,
  CmsSection,
  DashboardData,
  ListRecordsParams,
  RecordStatus,
  SectionMeta,
  UserRole,
} from '../types/cms'
import { statusLabel } from '../utils/status'

const storageKey = 'cms-datn-records-v2'

type RecordStore = Record<CmsSection, CmsRecord[]>

const delay = async () => new Promise((resolve) => window.setTimeout(resolve, 180))

const cloneRecords = (source: RecordStore): RecordStore =>
  Object.fromEntries(
    Object.entries(source).map(([key, value]) => [key, value.map((item) => ({ ...item }))]),
  ) as RecordStore

const readStore = (): RecordStore => {
  const raw = window.localStorage.getItem(storageKey)

  if (!raw) {
    const initialStore = cloneRecords(records)
    window.localStorage.setItem(storageKey, JSON.stringify(initialStore))
    return initialStore
  }

  return JSON.parse(raw) as RecordStore
}

const writeStore = (store: RecordStore) => {
  window.localStorage.setItem(storageKey, JSON.stringify(store))
}

const toAuthUser = (account: Account): AuthUser => ({
  id: account.id,
  email: account.email,
  name: account.name,
  role: account.role,
  hostId: account.hostId,
})

const canSeeRecord = (record: CmsRecord, role: UserRole, hostId?: string) => {
  if (role === 'admin') {
    return true
  }

  return record.hostId === hostId || !record.hostId
}

const formatCurrency = (value: number) =>
  new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(value)

const formatShortDate = (value: string) =>
  new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit' }).format(new Date(value))

const buildTrendSeries = (visibleBookings: CmsRecord[], visibleRevenue: CmsRecord[]) => {
  const points = new Map<string, { date: string; bookings: number; revenue: number }>()

  ;[...visibleBookings, ...visibleRevenue].forEach((record) => {
    if (!points.has(record.date)) {
      points.set(record.date, { date: record.date, bookings: 0, revenue: 0 })
    }
  })

  visibleBookings.forEach((record) => {
    const point = points.get(record.date)

    if (point) {
      point.bookings += 1
    }
  })

  visibleRevenue.forEach((record) => {
    const point = points.get(record.date)

    if (point) {
      point.revenue += record.amount ?? 0
    }
  })

  return Array.from(points.values())
    .sort((first, second) => first.date.localeCompare(second.date))
    .slice(-7)
    .map((point) => ({
      ...point,
      date: formatShortDate(point.date),
    }))
}

const buildStatusBreakdown = (visibleRecords: CmsRecord[]) => {
  const counts = visibleRecords.reduce<Partial<Record<RecordStatus, number>>>((accumulator, record) => {
    accumulator[record.status] = (accumulator[record.status] ?? 0) + 1
    return accumulator
  }, {})

  return Object.entries(counts).map(([status, value]) => ({
    status: status as RecordStatus,
    label: statusLabel[status as RecordStatus],
    value,
  }))
}

export const cmsService = {
  async login(email: string, password: string): Promise<AuthUser> {
    await delay()
    const account = accounts.find(
      (item) => item.email.toLowerCase() === email.toLowerCase() && item.password === password,
    )

    if (!account) {
      throw new Error('Email hoặc mật khẩu không đúng.')
    }

    return toAuthUser(account)
  },

  getSectionMeta(section: CmsSection): SectionMeta {
    return sectionMeta[section]
  },

  async getDashboard(role: UserRole, hostId?: string): Promise<DashboardData> {
    await delay()
    const store = readStore()
    const visibleRooms = store.rooms.filter((item) => canSeeRecord(item, role, hostId))
    const visibleBookings = store.bookings.filter((item) => canSeeRecord(item, role, hostId))
    const visibleComplaints = store.complaints.filter((item) => canSeeRecord(item, role, hostId))
    const visibleRevenue = store.revenue.filter((item) => canSeeRecord(item, role, hostId))
    const revenue = visibleRevenue.reduce((total, item) => total + (item.amount ?? 0), 0)
    const recentRecords = [...visibleBookings, ...visibleComplaints]
      .sort((first, second) => second.date.localeCompare(first.date))
      .slice(0, 6)

    return {
      metrics: [
        { label: 'Phòng', value: String(visibleRooms.length), trend: '+8% tháng này', tone: 'blue' },
        {
          label: 'Đặt phòng',
          value: String(visibleBookings.length),
          trend: '+12% tuần này',
          tone: 'green',
        },
        {
          label: 'Doanh thu',
          value: formatCurrency(revenue),
          trend: '+15% so với kỳ trước',
          tone: 'orange',
        },
        {
          label: 'Khiếu nại',
          value: String(visibleComplaints.length),
          trend: 'Cần xử lý trong 24h',
          tone: 'red',
        },
      ],
      trendSeries: buildTrendSeries(visibleBookings, visibleRevenue),
      statusBreakdown: buildStatusBreakdown([...visibleBookings, ...visibleRooms, ...visibleComplaints]),
      recentRecords,
    }
  },

  async listRecords(params: ListRecordsParams): Promise<CmsRecord[]> {
    await delay()
    const keyword = params.search?.trim().toLowerCase()
    const store = readStore()

    return store[params.section]
      .filter((item) => canSeeRecord(item, params.role, params.hostId))
      .filter((item) => !params.status || item.status === params.status)
      .filter((item) => {
        if (!keyword) {
          return true
        }

        return [item.title, item.subtitle, item.owner].some((value) =>
          value.toLowerCase().includes(keyword),
        )
      })
  },

  async updateRecordStatus(
    section: CmsSection,
    recordId: string,
    status: RecordStatus,
  ): Promise<CmsRecord> {
    await delay()
    const store = readStore()
    const currentRecords = store[section]
    const recordIndex = currentRecords.findIndex((item) => item.id === recordId)

    if (recordIndex < 0) {
      throw new Error('Không tìm thấy bản ghi.')
    }

    const updatedRecord = { ...currentRecords[recordIndex], status, date: '2026-05-22' }
    store[section] = currentRecords.map((item) => (item.id === recordId ? updatedRecord : item))
    writeStore(store)

    return updatedRecord
  },
}
