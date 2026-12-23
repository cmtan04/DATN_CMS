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

interface AdminDashboardResponse {
  totalUsers: number;
  totalOwners: number;
  totalLocations: number;
  totalBookings: number;
  totalRevenue: number;
  statusCounts: ApiBookingStatusCounts;
  series: ApiReportPoint[];
  recentBookings: ApiRecentBooking[];
  pendingQueues: {
    ownerApplications: number;
    refundRequests: number;
  };
}

export const dashboardApi = {
  async getDashboard(): Promise<DashboardData> {
    if (isMockModeEnabled()) {
      return cmsMockService.getDashboard("admin");
    }
    const { data } = await axiosClient.get<AdminDashboardResponse>(
      "/admin/dashboard",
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
          label: "Người dùng",
          value: String(data.totalUsers),
          trend: `${data.totalOwners} chủ cơ sở`,
          tone: "blue",
        },
        {
          label: "Địa điểm",
          value: String(data.totalLocations),
          trend: "Toàn hệ thống",
          tone: "orange",
        },
        {
          label: "Hàng đợi chờ duyệt",
          value: String(
            data.pendingQueues.ownerApplications +
              data.pendingQueues.refundRequests,
          ),
          trend: `${data.pendingQueues.ownerApplications} hồ sơ · ${data.pendingQueues.refundRequests} hoàn tiền`,
          tone: "red",
        },
      ],
      trendSeries: toTrendSeries(data.series),
      statusBreakdown: toStatusBreakdown(data.statusCounts),
      recentRecords: toRecentRecords(data.recentBookings),
    };
  },
};
