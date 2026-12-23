import { axiosClient, cmsMockService } from "@shared/services";
import { isMockModeEnabled } from "@shared/services/mock/mockConfig";
import {
  formatCurrency,
  toRecentRecords,
  toStatusBreakdown,
  toTrendSeries,
  type ApiBookingStatusCounts,
  type ApiRecentBooking,
  type ApiReportPoint,
} from "@shared/utils";
import type { DashboardData } from "@shared/types";

interface OwnerDashboardResponse {
  totalLocations: number;
  activeLocations: number;
  totalRooms: number;
  totalBookings: number;
  completedBookings: number;
  cancelledBookings: number;
  totalRevenue: number;
  statusCounts: ApiBookingStatusCounts;
  series: ApiReportPoint[];
  recentBookings: ApiRecentBooking[];
  occupancyRate: number;
}

export const dashboardApi = {
  async getDashboard(ownerId?: string): Promise<DashboardData> {
    if (isMockModeEnabled()) {
      return cmsMockService.getDashboard("owner", ownerId);
    }
    const { data } = await axiosClient.get<OwnerDashboardResponse>(
      "/owner/dashboard",
    );
    return {
      metrics: [
        {
          label: "Doanh thu",
          value: formatCurrency(data.totalRevenue),
          trend: `${data.totalBookings} đơn`,
          tone: "green",
        },
        {
          label: "Đơn hoàn thành",
          value: String(data.completedBookings),
          trend: `${data.cancelledBookings} đã hủy`,
          tone: "blue",
        },
        {
          label: "Địa điểm hoạt động",
          value: `${data.activeLocations}/${data.totalLocations}`,
          trend: `${data.totalRooms} phòng`,
          tone: "orange",
        },
        {
          label: "Tỷ lệ lấp đầy",
          value: `${data.occupancyRate}%`,
          trend: "Hiện tại",
          tone: "blue",
        },
      ],
      trendSeries: toTrendSeries(data.series),
      statusBreakdown: toStatusBreakdown(data.statusCounts),
      recentRecords: toRecentRecords(data.recentBookings),
    };
  },
};
