import { axiosClient, cmsMockService } from "@shared/services";
import { isMockModeEnabled } from "@shared/services/mock/mockConfig";
import {
  formatCurrency,
  toBookingMetrics,
  toReportCustomers,
  toStatusBreakdown,
  toTrendSeries,
  type ApiBookingStatusCounts,
  type ApiCustomer,
  type ApiReportPoint,
} from "@shared/utils";
import type { ReportFilter } from "@shared/hooks";
import type { ReportData } from "@shared/types";

interface RevenueReportResponse {
  items: Array<{
    locationId: number;
    locationName: string;
    bookingCount: number;
    totalRevenue: number;
  }>;
  totalBookings: number;
  totalRevenue: number;
  statusCounts: ApiBookingStatusCounts;
  series: ApiReportPoint[];
  recentCustomers: ApiCustomer[];
}

export const reportsApi = {
  async getReports(filter: ReportFilter, ownerId?: string): Promise<ReportData> {
    if (isMockModeEnabled()) {
      return cmsMockService.getReports("owner", ownerId);
    }
    const { data } = await axiosClient.get<RevenueReportResponse>(
      "/owner/reports/revenue",
      { params: filter },
    );
    return {
      metrics: [
        {
          label: "Tổng doanh thu",
          value: formatCurrency(data.totalRevenue),
          trend: `${data.totalBookings} đơn`,
          tone: "green",
        },
        {
          label: "Tổng đơn hợp lệ",
          value: String(data.totalBookings),
          trend: `${data.items.length} cơ sở`,
          tone: "blue",
        },
        ...toBookingMetrics(data.statusCounts),
      ],
      trendSeries: toTrendSeries(data.series),
      statusBreakdown: toStatusBreakdown(data.statusCounts),
      topLocations: data.items.slice(0, 5).map((item) => ({
        locationId: String(item.locationId),
        locationName: item.locationName,
        bookings: item.bookingCount,
        revenue: item.totalRevenue,
      })),
      recentCustomers: toReportCustomers(data.recentCustomers),
    };
  },

  async exportCsv(filter: ReportFilter): Promise<Blob> {
    const { data } = await axiosClient.get<Blob>("/owner/reports/export", {
      params: { ...filter, format: "csv" },
      responseType: "blob",
    });
    return data;
  },
};
