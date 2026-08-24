import type { AdminOwnerListQuery } from "../types";

export const adminOwnerQueryKeys = {
  all: ["admin-owners"] as const,
  lists: () => [...adminOwnerQueryKeys.all, "list"] as const,
  list: (params?: AdminOwnerListQuery) =>
    [...adminOwnerQueryKeys.lists(), params] as const,
};
