import type { AdminOwnerListQuery } from "../types";

export const adminOwnerQueryKeys = {
  all: ["admin-owners"] as const,
  lists: () => [...adminOwnerQueryKeys.all, "list"] as const,
  list: (params?: AdminOwnerListQuery) =>
    [...adminOwnerQueryKeys.lists(), params] as const,
  /** Not under `lists()`: reading the lists again must not repeat it. */
  revocation: (userId: string) =>
    [...adminOwnerQueryKeys.all, "revocation", userId] as const,
};
