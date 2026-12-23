import type { SectionToolbarConfig } from "@shared/types";

export const bookingToolbarConfig: SectionToolbarConfig = {
  searchPlaceholder: "Tìm theo mã đặt phòng, tên khách hàng...",
  filters: [
    {
      key: "status",
      placeholder: "Trạng thái",
      options: [
        { label: "Chờ xử lý", value: "pending" },
        { label: "Đã xác nhận", value: "confirmed" },
        { label: "Đã check-in", value: "checked_in" },
        { label: "Hoàn tất", value: "completed" },
        { label: "Đã hủy", value: "cancelled" },
        { label: "Không đến", value: "no_show" },
      ],
      width: 160,
    },
    {
      key: "bookingType",
      placeholder: "Hình thức",
      options: [
        { label: "Theo giờ (HOURLY)", value: "HOURLY" },
        { label: "Theo đêm (NIGHTLY)", value: "NIGHTLY" },
      ],
      width: 170,
    },
  ],
  sortOptions: [
    {
      label: "Ngày đặt: Mới nhất",
      value: "date_DESC",
      sortBy: "date",
      sortOrder: "DESC",
    },
    {
      label: "Ngày đặt: Cũ nhất",
      value: "date_ASC",
      sortBy: "date",
      sortOrder: "ASC",
    },
    {
      label: "Tổng tiền: Giảm dần",
      value: "amount_DESC",
      sortBy: "amount",
      sortOrder: "DESC",
    },
    {
      label: "Tổng tiền: Tăng dần",
      value: "amount_ASC",
      sortBy: "amount",
      sortOrder: "ASC",
    },
  ],
  defaultSort: {
    sortBy: "date",
    sortOrder: "DESC",
  },
};
