import { axiosClient, cmsMockService } from "@shared/services";
import { isMockModeEnabled } from "@shared/services/mock/mockConfig";

const ACTIVE = 0;
export const LOCKED_USER_STATUS = 2;

/** Locking needs a reason, which the person sees when signing in. */
export type UserStatusInput = { id: string } & (
  | { isLocked: true; reason: string }
  | { isLocked: false }
);

export const usersApi = {
  async updateStatus(input: UserStatusInput) {
    // The sample users page reads its rows from another store.
    if (isMockModeEnabled()) {
      await cmsMockService.updateRecordStatus(
        "users",
        input.id,
        input.isLocked ? "locked" : "active",
      );
    }
    const { data } = await axiosClient.patch(
      `/admin/users/${input.id}/status`,
      input.isLocked ? { status: LOCKED_USER_STATUS, reason: input.reason } : { status: ACTIVE },
    );
    return data;
  },
};
