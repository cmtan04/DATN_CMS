import { axiosClient, cmsMockService } from "@shared/services";
import { isMockModeEnabled } from "@shared/services/mock/mockConfig";
import { formatCurrency } from "@shared/utils";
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
}

export const reportsApi = {
  async getReports(ownerId?: string): Promise<ReportData> {
    if (isMockModeEnabled()) {
      return cmsMockService.getReports("owner", ownerId);
    }
    const { data } = await axiosClient.get<RevenueReportResponse>(
      "/owner/reports/revenue",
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
      ],
      trendSeries: [],
      statusBreakdown: [],
      topLocations: data.items.map((item) => ({
        locationId: String(item.locationId),
        locationName: item.locationName,
        bookings: item.bookingCount,
        revenue: item.totalRevenue,
      })),
      recentCustomers: [],
    };
  },

  async exportCsv(): Promise<Blob> {
    const { data } = await axiosClient.get<Blob>("/owner/reports/export", {
      params: { format: "csv" },
      responseType: "blob",
    });
    return data;
  },
};
