import { App } from "antd";
import { useConfirmedAction } from "@shared/hooks";
import { unlockRequestsKey } from "../../unlock-requests/api";
import { usersApi, type UserStatusInput } from "../api";

export const useUserStatus = () => {
  const { message } = App.useApp();

  return useConfirmedAction<unknown, UserStatusInput>({
    mutationFn: usersApi.updateStatus,
    fallback: "Không thể cập nhật trạng thái tài khoản.",
    // Unlocking accepts the request waiting for it.
    refresh: [["admin-users"], unlockRequestsKey],
    onDone: (_, { isLocked }) => {
      message.success(
        isLocked ? "Đã khóa tài khoản người dùng." : "Đã mở khóa tài khoản người dùng.",
      );
    },
  });
};
