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
import type { AdminReportQuery } from "@shared/hooks";
import type { DashboardData } from "@shared/types";

interface AdminDashboardResponse {
  totalUsers: number;
  totalOwners: number;
  /** In the period, of all places. One person can be in both. */
  newUsers: number;
  newOwners: number;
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
  async getDashboard(filter: AdminReportQuery): Promise<DashboardData> {
    if (isMockModeEnabled()) {
      return cmsMockService.getDashboard("admin");
    }
    const { data } = await axiosClient.get<AdminDashboardResponse>(
      "/admin/dashboard",
      { params: filter },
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
          label: "Khách mới",
          value: String(data.newUsers),
          trend: "Trong kỳ",
          tone: "blue",
        },
        {
          label: "Chủ cơ sở mới",
          value: String(data.newOwners),
          trend: "Trong kỳ",
          tone: "blue",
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
