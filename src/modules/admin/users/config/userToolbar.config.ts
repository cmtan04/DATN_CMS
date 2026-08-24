import type { SectionToolbarConfig } from "@shared/types";

export const userToolbarConfig: SectionToolbarConfig = {
  searchPlaceholder: "Tìm kiếm người dùng theo tên, email, SĐT...",
  filters: [
    {
      key: "status",
      placeholder: "Trạng thái",
      options: [
        { label: "Đang hoạt động", value: "active" },
        { label: "Bị khóa", value: "locked" },
      ],
      width: 160,
    },
  ],
  sortOptions: [
    {
      label: "Ngày tham gia: Mới nhất",
      value: "date_DESC",
      sortBy: "date",
      sortOrder: "DESC",
    },
    {
      label: "Ngày tham gia: Cũ nhất",
      value: "date_ASC",
      sortBy: "date",
      sortOrder: "ASC",
    },
  ],
  defaultSort: {
    sortBy: "date",
    sortOrder: "DESC",
  },
};
