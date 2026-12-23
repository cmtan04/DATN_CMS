import {
  BankOutlined,
  BarChartOutlined,
  BookOutlined,
  CalendarOutlined,
  DashboardOutlined,
  DollarOutlined,
  HomeOutlined,
  QuestionCircleOutlined,
  StarOutlined,
  TagsOutlined,
  TeamOutlined,
  UnlockOutlined,
  UserOutlined,
  WalletOutlined,
} from "@ant-design/icons";
import type { ReactNode } from "react";
import type { RoleRouteKey } from "../../modules/auth/utils/role";
import type { UserRole } from "../types";

export interface RoleMenuItem {
  key: RoleRouteKey;
  icon: ReactNode;
  label: string;
}

export const roleMenuItems: Record<UserRole, RoleMenuItem[]> = {
  admin: [
    { key: "dashboard", icon: <DashboardOutlined />, label: "Dashboard" },
    { key: "owners", icon: <BankOutlined />, label: "Quản lý chủ phòng" },
    { key: "locations", icon: <HomeOutlined />, label: "Quản lý địa điểm" },
    { key: "unlock-requests", icon: <UnlockOutlined />, label: "Yêu cầu mở khóa" },
    { key: "users", icon: <UserOutlined />, label: "Quản lý người dùng" },
    { key: "bookings", icon: <BookOutlined />, label: "Quản lý đặt phòng" },
    { key: "reviews", icon: <StarOutlined />, label: "Kiểm duyệt đánh giá" },
    { key: "questions", icon: <QuestionCircleOutlined />, label: "Hỏi đáp" },
    { key: "categories", icon: <TagsOutlined />, label: "Danh mục & Tiện ích" },
    { key: "refunds", icon: <DollarOutlined />, label: "Đối soát hoàn tiền" },
    { key: "payouts", icon: <WalletOutlined />, label: "Chi trả chủ cơ sở" },
    { key: "reports", icon: <BarChartOutlined />, label: "Xem báo cáo" },
  ],
  owner: [
    { key: "dashboard", icon: <DashboardOutlined />, label: "Dashboard" },
    { key: "locations", icon: <HomeOutlined />, label: "Quản lý địa điểm" },
    {
      key: "calendar",
      icon: <CalendarOutlined />,
      label: "Xem lịch đặt phòng",
    },
    { key: "customers", icon: <TeamOutlined />, label: "Quản lý khách hàng" },
    { key: "bookings", icon: <BookOutlined />, label: "Quản lý đặt phòng" },
    { key: "reviews", icon: <StarOutlined />, label: "Quản lý đánh giá" },
    { key: "questions", icon: <QuestionCircleOutlined />, label: "Hỏi đáp" },
    { key: "payouts", icon: <WalletOutlined />, label: "Chi trả" },
    { key: "reports", icon: <BarChartOutlined />, label: "Xem báo cáo" },
  ],
};
