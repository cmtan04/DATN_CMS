import type { SectionToolbarConfig } from "@shared/types";

export const ownerToolbarConfig: SectionToolbarConfig = {
  searchPlaceholder: "Tìm kiếm theo Email, Họ tên, SĐT...",
  filters: [
    {
      key: "status",
      placeholder: "Trạng thái duyệt",
      options: [
        { label: "Chờ duyệt", value: "pending" },
        { label: "Đã duyệt", value: "active" },
        { label: "Đã từ chối", value: "rejected" },
      ],
      width: 160,
    },
  ],
  sortOptions: [
    {
      label: "Ngày đăng ký: Mới nhất",
      value: "updatedAt_DESC",
      sortBy: "updatedAt",
      sortOrder: "DESC",
    },
    {
      label: "Ngày đăng ký: Sớm nhất",
      value: "updatedAt_ASC",
      sortBy: "updatedAt",
      sortOrder: "ASC",
    },
    {
      label: "Email: A - Z",
      value: "email_ASC",
      sortBy: "email",
      sortOrder: "ASC",
    },
  ],
  defaultSort: {
    sortBy: "updatedAt",
    sortOrder: "DESC",
  },
};
