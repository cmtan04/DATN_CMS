import type { SectionToolbarConfig } from "@shared/types";

export const customerToolbarConfig: SectionToolbarConfig = {
  searchPlaceholder: "Tìm kiếm khách hàng theo tên, email, SĐT...",
  filters: [
    {
      key: "status",
      placeholder: "Trạng thái",
      options: [
        { label: "Đang hoạt động", value: "active" },
        { label: "Tạm khóa", value: "locked" },
      ],
      width: 150,
    },
  ],
  sortOptions: [
    {
      label: "Hoạt động: Mới nhất",
      value: "date_DESC",
      sortBy: "date",
      sortOrder: "DESC",
    },
    {
      label: "Giá trị đơn: Giảm dần",
      value: "amount_DESC",
      sortBy: "amount",
      sortOrder: "DESC",
    },
    {
      label: "Giá trị đơn: Tăng dần",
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
