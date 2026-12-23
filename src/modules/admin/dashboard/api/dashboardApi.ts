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
import type { ReportPeriod } from "@shared/hooks";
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
    ownerPayouts: number;
  };
}

export const dashboardApi = {
  async getDashboard(period: ReportPeriod): Promise<DashboardData> {
    if (isMockModeEnabled()) {
      return cmsMockService.getDashboard("admin");
    }
    const { data } = await axiosClient.get<AdminDashboardResponse>(
      "/admin/dashboard",
      { params: period },
    );
    const { ownerApplications, refundRequests, ownerPayouts } = data.pendingQueues;
    return {
      metrics: [
        {
          label: "Tổng doanh thu",
          value: formatCurrency(data.totalRevenue),
          trend: `${data.totalBookings} đơn đặt trong kỳ`,
          tone: "green",
        },
        {
          label: "Người dùng",
          value: String(data.totalUsers),
          trend: `${data.totalOwners} chủ cơ sở · đến nay`,
          tone: "blue",
        },
        {
          label: "Địa điểm",
          value: String(data.totalLocations),
          trend: "Đến nay",
          tone: "orange",
        },
        {
          label: "Hàng đợi chờ duyệt",
          value: String(ownerApplications + refundRequests + ownerPayouts),
          trend: `${ownerApplications} hồ sơ · ${refundRequests} hoàn tiền · ${ownerPayouts} chi trả`,
          tone: "red",
        },
      ],
      trendSeries: toTrendSeries(data.series),
      statusBreakdown: toStatusBreakdown(data.statusCounts),
      recentRecords: toRecentRecords(data.recentBookings),
    };
  },
};
