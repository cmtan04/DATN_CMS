import type { SectionToolbarConfig } from "@shared/types";
import type { LocationTypeResponse } from "../types";

export const locationToolbarConfig = (
  locationType: LocationTypeResponse[] = [],
): SectionToolbarConfig => {
  return {
    searchPlaceholder: "Tìm kiếm theo tên, địa chỉ",
    filters: [
      {
        key: "locationTypeId",
        placeholder: "Loại địa điểm",
        options: locationType.map((type) => ({
          label: type.name,
          value: String(type.id),
        })),
        width: "140px",
      },
      {
        key: "status",
        placeholder: "Trạng thái",
        options: [
          { label: "Đang hoạt động", value: "active" },
          { label: "Tạm ngưng", value: "hidden" },
          { label: "Chờ duyệt", value: "pending" },
        ],
      },
    ],
    sortOptions: [
      {
        label: "Ngày thêm: Mới nhất",
        value: "createdAt_DESC",
        sortBy: "createdAt",
        sortOrder: "DESC",
      },
      {
        label: "Ngày thêm: Sớm nhất",
        value: "createdAt_ASC",
        sortBy: "createdAt",
        sortOrder: "ASC",
      },
      {
        label: "Giá thuê: Tăng dần",
        value: "price_ASC",
        sortBy: "price",
        sortOrder: "ASC",
      },
      {
        label: "Giá thuê: Giảm dần",
        value: "price_DESC",
        sortBy: "price",
        sortOrder: "DESC",
      },
    ],
    defaultSort: {
      sortBy: "createdAt",
      sortOrder: "DESC",
    },
  };
};
