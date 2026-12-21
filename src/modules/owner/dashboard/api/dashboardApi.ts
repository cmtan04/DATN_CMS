import { axiosClient, cmsMockService } from "@shared/services";
import { isMockModeEnabled } from "@shared/services/mock/mockConfig";
import { formatCurrency } from "@shared/utils";
import type { DashboardData } from "@shared/types";

interface OwnerDashboardResponse {
  totalLocations: number;
  activeLocations: number;
  totalRooms: number;
  totalBookings: number;
  completedBookings: number;
  cancelledBookings: number;
  totalRevenue: number;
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
      trendSeries: [],
      statusBreakdown: [
        { status: "completed", label: "Hoàn thành", value: data.completedBookings },
        { status: "cancelled", label: "Đã hủy", value: data.cancelledBookings },
        {
          status: "confirmed",
          label: "Khác",
          value: Math.max(0, data.totalBookings - data.completedBookings - data.cancelledBookings),
        },
      ],
      recentRecords: [],
    };
  },
};
