import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App as AntdApp } from "antd";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { axiosClient } from "@shared/services";
import { AuthProvider } from "../../providers/AuthProvider";
import { OwnerRegisterPage } from "./index";

const renderOwnerRegister = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <AntdApp>
        <AuthProvider>
          <MemoryRouter initialEntries={["/register-owner"]}>
            <Routes>
              <Route path="/register-owner" element={<OwnerRegisterPage />} />
              <Route path="/login" element={<div>Login Page</div>} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      </AntdApp>
    </QueryClientProvider>,
  );
};

const fillValidOwnerForm = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.type(screen.getByLabelText("Họ và tên"), "Nguyễn Văn Đối Tác");
  await user.type(screen.getByLabelText("Email"), "partner@stayhub.vn");
  await user.type(screen.getByLabelText("Số điện thoại"), "0912345678");
  await user.type(screen.getByLabelText("Mật khẩu"), "Partner1");
  await user.type(screen.getByLabelText("Xác nhận mật khẩu"), "Partner1");
  await user.type(
    screen.getByLabelText("Tên cơ sở kinh doanh"),
    "StayHub Homestay Hà Nội",
  );
  await user.type(
    screen.getByLabelText("Địa chỉ cơ sở kinh doanh"),
    "12 Phố Huế, Hai Bà Trưng, Hà Nội",
  );
};

describe("OwnerRegisterPage (UC-01.7)", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("validates required fields and optional URL format before calling API", async () => {
    const user = userEvent.setup();
    const postSpy = vi.spyOn(axiosClient, "post");
    renderOwnerRegister();

    await user.click(
      screen.getByRole("button", { name: "Tiếp tục xác thực Email OTP" }),
    );
    expect(
      await screen.findByText("Vui lòng nhập họ và tên."),
    ).toBeInTheDocument();
    expect(postSpy).not.toHaveBeenCalled();

    await fillValidOwnerForm(user);
    await user.type(
      screen.getByLabelText("Liên kết tài liệu định danh (tùy chọn)"),
      "not-a-valid-url",
    );
    await user.click(
      screen.getByRole("button", { name: "Tiếp tục xác thực Email OTP" }),
    );

    expect(
      await screen.findByText(/Liên kết tài liệu định danh không đúng định dạng URL/i),
    ).toBeInTheDocument();
    expect(postSpy).not.toHaveBeenCalled();
  });

  it("handles 409 conflict on OTP send and preserves form values when OTP verify fails", async () => {
    const user = userEvent.setup();
    vi.spyOn(axiosClient, "post")
      .mockRejectedValueOnce({
        isAxiosError: true,
        response: {
          status: 409,
          data: { message: "Email đã có hồ sơ Chủ cơ sở đang chờ duyệt." },
        },
      })
      .mockResolvedValueOnce({ data: { success: true, message: "OTP sent" } })
      .mockRejectedValueOnce({
        isAxiosError: true,
        response: { status: 400, data: { message: "Mã OTP hết hạn." } },
      });

    renderOwnerRegister();
    await fillValidOwnerForm(user);

    await user.click(
      screen.getByRole("button", { name: "Tiếp tục xác thực Email OTP" }),
    );
    expect(
      await screen.findByText("Email đã có hồ sơ Chủ cơ sở đang chờ duyệt."),
    ).toBeInTheDocument();

    // Retry sending OTP -> succeeds to Step 2
    await user.click(
      screen.getByRole("button", { name: "Tiếp tục xác thực Email OTP" }),
    );
    expect(await screen.findByLabelText("Mã OTP 6 chữ số")).toBeInTheDocument();

    await user.type(screen.getByLabelText("Mã OTP 6 chữ số"), "999999");
    await user.click(screen.getByRole("button", { name: "Hoàn tất đăng ký" }));
    expect(await screen.findByText("Mã OTP hết hạn.")).toBeInTheDocument();

    // Go back to Step 1 and confirm form values are preserved
    await user.click(screen.getByRole("button", { name: "Quay lại chỉnh sửa" }));
    expect((screen.getByLabelText("Họ và tên") as HTMLInputElement).value).toBe(
      "Nguyễn Văn Đối Tác",
    );
    expect(
      (screen.getByLabelText("Tên cơ sở kinh doanh") as HTMLInputElement).value,
    ).toBe("StayHub Homestay Hà Nội");
  });

  it("verifies OWN OTP, omits blank optional fields & otp, and shows pending approval result", async () => {
    const user = userEvent.setup();
    const postSpy = vi
      .spyOn(axiosClient, "post")
      .mockResolvedValueOnce({ data: { success: true, message: "OTP sent" } })
      .mockResolvedValueOnce({
        data: {
          success: true,
          message: "OTP verified",
          resetToken: "own-verify-tok",
        },
      })
      .mockResolvedValueOnce({
        data: {
          message: "Owner registration submitted",
          applicationId: 42,
          ownerRequestStatus: 1,
        },
      });

    renderOwnerRegister();
    await fillValidOwnerForm(user);

    await user.click(
      screen.getByRole("button", { name: "Tiếp tục xác thực Email OTP" }),
    );
    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledWith("/otp/send", {
        email: "partner@stayhub.vn",
        purpose: "OWN",
      });
    });

    await user.type(
      await screen.findByLabelText("Mã OTP 6 chữ số"),
      "654321",
    );
    await user.click(screen.getByRole("button", { name: "Hoàn tất đăng ký" }));

    await waitFor(() => {
      expect(postSpy).toHaveBeenNthCalledWith(2, "/otp/verify", {
        email: "partner@stayhub.vn",
        otp: "654321",
        purpose: "OWN",
      });
      expect(postSpy).toHaveBeenNthCalledWith(3, "/auth/owner-register", {
        fullName: "Nguyễn Văn Đối Tác",
        email: "partner@stayhub.vn",
        phoneNumber: "0912345678",
        password: "Partner1",
        businessName: "StayHub Homestay Hà Nội",
        businessAddress: "12 Phố Huế, Hai Bà Trưng, Hà Nội",
        verificationToken: "own-verify-tok",
      });
    });

    expect(
      await screen.findByText(/Hồ sơ đăng ký Chủ cơ sở đã được gửi/i),
    ).toBeInTheDocument();
    expect(screen.getByText(/#42/)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Quay lại đăng nhập" }),
    ).toBeInTheDocument();
  });
});
