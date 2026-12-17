import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App as AntdApp } from "antd";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AuthContext, type AuthContextValue } from "../../context/authContext";
import type { User } from "../../types";
import * as uploadService from "@shared/services/upload.service";
import { axiosClient } from "@shared/services";
import { AccountSettingsModal } from "./index";

const baseUser: User = {
  id: 1,
  email: "owner@stayhub.vn",
  userRole: 1,
  status: 1,
  ownerRequestStatus: 2,
  profile: {
    fullName: "Nguyễn Văn Chủ",
    phoneNumber: "0912345678",
    avatarUrl: "https://cdn.example.com/old-avatar.png",
  },
};

const renderModal = (userOverride: User = baseUser) => {
  const setUser = vi.fn();
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  queryClient.setQueryData(["auth", "current-user"], userOverride);

  const authValue: AuthContextValue = {
    user: userOverride,
    accessToken: "token-1",
    isAuthenticated: true,
    isBootstrapping: false,
    isSigningIn: false,
    authError: "",
    setUser,
    signIn: vi.fn(),
    signOut: vi.fn(),
    clearError: vi.fn(),
  };

  const onClose = vi.fn();

  const utils = render(
    <QueryClientProvider client={queryClient}>
      <AntdApp>
        <AuthContext.Provider value={authValue}>
          <AccountSettingsModal open onClose={onClose} />
        </AuthContext.Provider>
      </AntdApp>
    </QueryClientProvider>,
  );

  return { ...utils, setUser, onClose, queryClient };
};

describe("AccountSettingsModal (UC-01.3 & UC-01.4)", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("prefills user.profile, keeps email read-only, and renders no bio field", () => {
    renderModal();

    const emailInput = screen.getByLabelText("Email") as HTMLInputElement;
    expect(emailInput.value).toBe("owner@stayhub.vn");
    expect(emailInput.disabled).toBe(true);

    expect((screen.getByLabelText("Họ và tên") as HTMLInputElement).value).toBe(
      "Nguyễn Văn Chủ",
    );
    expect(
      (screen.getByLabelText("Số điện thoại") as HTMLInputElement).value,
    ).toBe("0912345678");
    expect(screen.queryByLabelText(/tiểu sử|bio/i)).not.toBeInTheDocument();
  });

  it("validates Vietnamese phone format and warns on unchanged submit without calling API", async () => {
    const user = userEvent.setup();
    const patchSpy = vi.spyOn(axiosClient, "patch");
    renderModal();

    await user.click(screen.getByRole("button", { name: "Lưu thay đổi" }));
    expect(
      await screen.findByText("Không có thông tin nào thay đổi."),
    ).toBeInTheDocument();
    expect(patchSpy).not.toHaveBeenCalled();

    const phoneInput = screen.getByLabelText("Số điện thoại");
    await user.clear(phoneInput);
    await user.type(phoneInput, "12345");
    await user.click(screen.getByRole("button", { name: "Lưu thay đổi" }));

    expect(
      await screen.findByText(/Số điện thoại không đúng định dạng/i),
    ).toBeInTheDocument();
    expect(patchSpy).not.toHaveBeenCalled();
  });

  it("updates profile, syncs AuthContext setUser and query cache", async () => {
    const user = userEvent.setup();
    const updatedUser: User = {
      ...baseUser,
      profile: {
        fullName: "Nguyễn Văn Mới",
        phoneNumber: "0987654321",
        avatarUrl: "https://cdn.example.com/old-avatar.png",
      },
    };
    const patchSpy = vi
      .spyOn(axiosClient, "patch")
      .mockResolvedValueOnce({ data: updatedUser });

    const { setUser, queryClient } = renderModal();

    const nameInput = screen.getByLabelText("Họ và tên");
    await user.clear(nameInput);
    await user.type(nameInput, "  Nguyễn Văn Mới  ");

    const phoneInput = screen.getByLabelText("Số điện thoại");
    await user.clear(phoneInput);
    await user.type(phoneInput, "0987654321");

    await user.click(screen.getByRole("button", { name: "Lưu thay đổi" }));

    await waitFor(() => {
      expect(patchSpy).toHaveBeenCalledWith("/users/me", {
        fullName: "Nguyễn Văn Mới",
        phoneNumber: "0987654321",
      });
    });

    expect(setUser).toHaveBeenCalledWith(
      expect.objectContaining({
        profile: expect.objectContaining({
          fullName: "Nguyễn Văn Mới",
          phoneNumber: "0987654321",
        }),
      }),
    );
    expect(
      (queryClient.getQueryData(["auth", "current-user"]) as User)?.profile
        ?.fullName,
    ).toBe("Nguyễn Văn Mới");
  });

  it("uploads avatar via Cloudinary helper and preserves previous avatar on failure", async () => {
    const user = userEvent.setup();
    const uploadSpy = vi
      .spyOn(uploadService, "uploadImageWithSignature")
      .mockRejectedValueOnce(new Error("Upload thất bại"))
      .mockResolvedValueOnce("https://cdn.example.com/new-avatar.png");

    const patchSpy = vi.spyOn(axiosClient, "patch").mockResolvedValueOnce({
      data: {
        ...baseUser,
        profile: {
          ...baseUser.profile!,
          avatarUrl: "https://cdn.example.com/new-avatar.png",
        },
      },
    });

    renderModal();

    const fileInput = screen.getByTestId("avatar-file-input");
    const badFile = new File(["bytes"], "avatar.png", { type: "image/png" });
    fireEvent.change(fileInput, { target: { files: [badFile] } });

    expect(await screen.findByText("Upload thất bại")).toBeInTheDocument();

    const goodFile = new File(["bytes"], "avatar2.png", { type: "image/png" });
    fireEvent.change(fileInput, { target: { files: [goodFile] } });

    await waitFor(() => expect(uploadSpy).toHaveBeenCalledTimes(2));

    await user.click(screen.getByRole("button", { name: "Lưu thay đổi" }));

    await waitFor(() => {
      expect(patchSpy).toHaveBeenCalledWith("/users/me", {
        avatarUrl: "https://cdn.example.com/new-avatar.png",
      });
    });
  });

  it("validates password strength/confirmation, resets on success, and surfaces backend 400 error", async () => {
    const user = userEvent.setup();
    const postSpy = vi
      .spyOn(axiosClient, "post")
      .mockRejectedValueOnce({
        isAxiosError: true,
        response: { status: 400, data: { message: "Mật khẩu hiện tại không đúng." } },
      })
      .mockResolvedValueOnce({
        data: { message: "Password changed successfully" },
      });

    renderModal();

    await user.click(screen.getByRole("tab", { name: "Đổi mật khẩu" }));

    // Weak password check
    await user.type(screen.getByLabelText("Mật khẩu hiện tại"), "OldPass1");
    await user.type(screen.getByLabelText("Mật khẩu mới"), "12345");
    await user.type(screen.getByLabelText("Xác nhận mật khẩu mới"), "123456");
    await user.click(screen.getByRole("button", { name: "Cập nhật mật khẩu" }));

    expect(
      await screen.findByText(/Mật khẩu tối thiểu 6 ký tự/i),
    ).toBeInTheDocument();
    expect(postSpy).not.toHaveBeenCalled();

    // Valid format -> backend 400 wrong current password
    await user.clear(screen.getByLabelText("Mật khẩu mới"));
    await user.type(screen.getByLabelText("Mật khẩu mới"), "NewPass1");
    await user.clear(screen.getByLabelText("Xác nhận mật khẩu mới"));
    await user.type(screen.getByLabelText("Xác nhận mật khẩu mới"), "NewPass1");
    await user.click(screen.getByRole("button", { name: "Cập nhật mật khẩu" }));

    expect(
      await screen.findByText("Mật khẩu hiện tại không đúng."),
    ).toBeInTheDocument();

    // Success resets fields
    await user.click(screen.getByRole("button", { name: "Cập nhật mật khẩu" }));
    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledTimes(2);
      expect(
        (screen.getByLabelText("Mật khẩu hiện tại") as HTMLInputElement).value,
      ).toBe("");
    });
  });
});
