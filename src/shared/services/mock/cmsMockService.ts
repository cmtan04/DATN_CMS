import type {
  Account,
  AuthUser,
  LocationRecord,
  CmsSection,
  DashboardData,
  ListRecordsParams,
  RecordStatus,
  ReportData,
  UserRole,
} from "../../types";
import { formatCurrency, statusLabel } from "../../utils";
import { accounts, records } from "./fixtures";

export const CMS_MOCK_RECORDS_STORAGE_KEY = "cms-datn-records-v5";
const storageKey = CMS_MOCK_RECORDS_STORAGE_KEY;

type RecordStore = Record<CmsSection, LocationRecord[]>;

const delay = async () =>
  new Promise((resolve) => window.setTimeout(resolve, 180));

const cloneRecords = (source: RecordStore): RecordStore =>
  Object.fromEntries(
    Object.entries(source).map(([key, value]) => [
      key,
      value.map((item) => ({ ...item })),
    ]),
  ) as RecordStore;

const readStore = (): RecordStore => {
  const raw = window.localStorage.getItem(storageKey);

  if (!raw) {
    const initialStore = cloneRecords(records);
    window.localStorage.setItem(storageKey, JSON.stringify(initialStore));
    return initialStore;
  }

  return JSON.parse(raw) as RecordStore;
};

const writeStore = (store: RecordStore) => {
  window.localStorage.setItem(storageKey, JSON.stringify(store));
};

const toAuthUser = (account: Account): AuthUser => ({
  id: account.id,
  email: account.email,
  name: account.name,
  role: account.role,
  ownerId: account.ownerId,
});

const canSeeRecord = (
  record: LocationRecord,
  role: UserRole,
  ownerId?: string,
) => {
  if (role === "admin") {
    return true;
  }

  return (
    record.ownerId === ownerId ||
    !record.ownerId ||
    (ownerId === "102" && record.ownerId === "owner-1")
  );
};

const formatShortDate = (value: string) =>
  new Intl.DateTimeFormat("vi-VN", { day: "2-digit", month: "2-digit" }).format(
    new Date(value),
  );

const buildTrendSeries = (
  visibleBookings: LocationRecord[],
  visibleRevenue: LocationRecord[],
) => {
  const points = new Map<
    string,
    { date: string; bookings: number; revenue: number }
  >();

  [...visibleBookings, ...visibleRevenue].forEach((record) => {
    if (!points.has(record.date)) {
      points.set(record.date, { date: record.date, bookings: 0, revenue: 0 });
    }
  });

  visibleBookings.forEach((record) => {
    const point = points.get(record.date);

    if (point) {
      point.bookings += 1;
    }
  });

  visibleRevenue.forEach((record) => {
    const point = points.get(record.date);

    if (point) {
      point.revenue += record.amount ?? 0;
    }
  });

  return Array.from(points.values())
    .sort((first, second) => first.date.localeCompare(second.date))
    .slice(-7)
    .map((point) => ({
      ...point,
      date: formatShortDate(point.date),
    }));
};

const buildStatusBreakdown = (visibleRecords: LocationRecord[]) => {
  const counts = visibleRecords.reduce<Partial<Record<RecordStatus, number>>>(
    (accumulator, record) => {
      accumulator[record.status] = (accumulator[record.status] ?? 0) + 1;
      return accumulator;
    },
    {},
  );

  return Object.entries(counts).map(([status, value]) => ({
    status: status as RecordStatus,
    label: statusLabel[status as RecordStatus],
    value,
  }));
};

const buildReportTrendSeries = (
  visibleBookings: LocationRecord[],
  visibleRevenue: LocationRecord[],
  locationCount: number,
) => {
  const points = new Map<
    string,
    { date: string; bookings: number; revenue: number; occupancy: number }
  >();

  [...visibleBookings, ...visibleRevenue].forEach((record) => {
    if (!points.has(record.date)) {
      points.set(record.date, {
        date: record.date,
        bookings: 0,
        revenue: 0,
        occupancy: 0,
      });
    }
  });

  visibleBookings.forEach((record) => {
    const point = points.get(record.date);

    if (point) {
      point.bookings += 1;
    }
  });

  visibleRevenue.forEach((record) => {
    const point = points.get(record.date);

    if (point) {
      point.revenue += record.amount ?? 0;
    }
  });

  return Array.from(points.values())
    .sort((first, second) => first.date.localeCompare(second.date))
    .slice(-10)
    .map((point) => ({
      ...point,
      date: formatShortDate(point.date),
      occupancy: Math.min(
        100,
        Math.round((point.bookings / Math.max(locationCount, 1)) * 100),
      ),
    }));
};

const buildTopLocations = (
  visibleLocations: LocationRecord[],
  visibleBookings: LocationRecord[],
) =>
  visibleLocations
    .map((loc) => {
      const locationBookings = visibleBookings.filter(
        (booking) =>
          booking.subtitle === loc.title ||
          booking.subtitle.includes(loc.title),
      );

      return {
        locationId: loc.id,
        locationName: loc.title,
        bookings: locationBookings.length,
        revenue: locationBookings.reduce(
          (total, booking) => total + (booking.amount ?? 0),
          0,
        ),
      };
    })
    .sort((first, second) => second.revenue - first.revenue)
    .slice(0, 5);

const extractBookingCount = (value: string) => {
  const match = value.match(/^\d+/);

  return match ? Number(match[0]) : 1;
};

const buildRecentCustomers = (visibleCustomers: LocationRecord[]) =>
  visibleCustomers
    .sort((first, second) => second.date.localeCompare(first.date))
    .slice(0, 5)
    .map((customer) => ({
      customerId: customer.id,
      customerName: customer.title,
      bookings: extractBookingCount(customer.subtitle),
      revenue: customer.amount ?? 0,
      lastBookingDate: formatShortDate(customer.date),
    }));

export const cmsMockService = {
  async updateBookingStatusByCode(
    bookingCode: string,
    status: RecordStatus,
  ): Promise<void> {
    const normalized = bookingCode.trim().toUpperCase();
    if (!normalized) return;

    const store = readStore();
    let changed = false;
    store.bookings = store.bookings.map((record) => {
      const code = record.title.split(" - ")[0]?.trim().toUpperCase();
      if (
        record.id.toUpperCase() === normalized ||
        code === normalized ||
        record.title.toUpperCase().startsWith(normalized)
      ) {
        changed = true;
        return { ...record, status };
      }
      return record;
    });

    if (changed) {
      writeStore(store);
    }
  },

  async login(email: string, password: string): Promise<AuthUser> {
    await delay();
    const account = accounts.find(
      (item) =>
        item.email.toLowerCase() === email.toLowerCase() &&
        item.password === password,
    );

    if (!account) {
      throw new Error("Email hoặc mật khẩu không đúng.");
    }

    return toAuthUser(account);
  },

  async getDashboard(role: UserRole, ownerId?: string): Promise<DashboardData> {
    await delay();
    const store = readStore();
    const visibleLocations = store.locations.filter((item) =>
      canSeeRecord(item, role, ownerId),
    );
    const visibleBookings = store.bookings.filter((item) =>
      canSeeRecord(item, role, ownerId),
    );
    const visibleComplaints = store.complaints.filter((item) =>
      canSeeRecord(item, role, ownerId),
    );
    const visibleRevenue = store.revenue.filter((item) =>
      canSeeRecord(item, role, ownerId),
    );
    const revenue = visibleRevenue.reduce(
      (total, item) => total + (item.amount ?? 0),
      0,
    );
    const recentRecords = [...visibleBookings, ...visibleComplaints]
      .sort((first, second) => second.date.localeCompare(first.date))
      .slice(0, 6);

    return {
      metrics: [
        {
          label: "Địa điểm",
          value: String(visibleLocations.length),
          trend: "+8% tháng này",
          tone: "blue",
        },
        {
          label: "Đặt phòng",
          value: String(visibleBookings.length),
          trend: "+12% tuần này",
          tone: "green",
        },
        {
          label: "Doanh thu",
          value: formatCurrency(revenue),
          trend: "+15% so với kỳ trước",
          tone: "orange",
        },
        {
          label: "Khiếu nại",
          value: String(visibleComplaints.length),
          trend: "Cần xử lý trong 24h",
          tone: "red",
        },
      ],
      trendSeries: buildTrendSeries(visibleBookings, visibleRevenue),
      statusBreakdown: buildStatusBreakdown([
        ...visibleBookings,
        ...visibleLocations,
        ...visibleComplaints,
      ]),
      recentRecords,
    };
  },

  async getReports(role: UserRole, ownerId?: string): Promise<ReportData> {
    await delay();
    const store = readStore();
    const visibleLocations = store.locations.filter((item) =>
      canSeeRecord(item, role, ownerId),
    );
    const visibleBookings = store.bookings.filter((item) =>
      canSeeRecord(item, role, ownerId),
    );
    const visibleCustomers = store.customers.filter((item) =>
      canSeeRecord(item, role, ownerId),
    );
    const visibleRevenue = store.revenue.filter((item) =>
      canSeeRecord(item, role, ownerId),
    );
    const revenue = visibleRevenue.reduce(
      (total, item) => total + (item.amount ?? 0),
      0,
    );
    const completedBookings = visibleBookings.filter(
      (item) => item.status === "completed",
    ).length;

    return {
      metrics: [
        {
          label: "Tong doanh thu",
          value: formatCurrency(revenue),
          trend: "+15% so voi ky truoc",
          tone: "orange",
        },
        {
          label: "Luot dat phong",
          value: String(visibleBookings.length),
          trend: `${completedBookings} booking da hoan tat`,
          tone: "green",
        },
        {
          label: "Địa điểm đang quản lý",
          value: String(visibleLocations.length),
          trend: `${visibleLocations.filter((item) => item.status === "active").length} địa điểm đang hiển thị`,
          tone: "blue",
        },
        {
          label: "Khach hang",
          value: String(visibleCustomers.length),
          trend: "Tinh theo khach da dat phong",
          tone: "red",
        },
      ],
      trendSeries: buildReportTrendSeries(
        visibleBookings,
        visibleRevenue,
        visibleLocations.length,
      ),
      statusBreakdown: buildStatusBreakdown([
        ...visibleBookings,
        ...visibleLocations,
      ]),
      topLocations: buildTopLocations(visibleLocations, visibleBookings),
      recentCustomers: buildRecentCustomers(visibleCustomers),
    };
  },

  async listRecords(params: ListRecordsParams): Promise<LocationRecord[]> {
    await delay();
    const keyword = params.search?.trim().toLowerCase();
    const store = readStore();

    return store[params.section]
      .filter((item) => canSeeRecord(item, params.role, params.ownerId))
      .filter((item) => !params.status || item.status === params.status)
      .filter(
        (item) =>
          !params.bookingType ||
          (item.bookingType ?? "NIGHTLY") === params.bookingType,
      )
      .filter((item) => {
        if (!keyword) {
          return true;
        }

        return [item.title, item.subtitle, item.owner].some((value) =>
          value.toLowerCase().includes(keyword),
        );
      });
  },

  async updateRecordStatus(
    section: CmsSection,
    recordId: string,
    status: RecordStatus,
  ): Promise<LocationRecord> {
    await delay();
    const store = readStore();
    const currentRecords = store[section];
    const recordIndex = currentRecords.findIndex(
      (item) => item.id === recordId,
    );

    if (recordIndex < 0) {
      throw new Error("Không tìm thấy bản ghi.");
    }

    const updatedRecord = {
      ...currentRecords[recordIndex],
      status,
      date: "2026-05-22",
    };
    store[section] = currentRecords.map((item) =>
      item.id === recordId ? updatedRecord : item,
    );
    writeStore(store);

    return updatedRecord;
  },
};
