import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App as AntdApp } from "antd";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axiosClient } from "@shared/services";
import { AuthProvider } from "../../providers/AuthProvider";
import { ForgotPasswordPage } from "./index";

const renderForgotPassword = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <AntdApp>
        <AuthProvider>
          <MemoryRouter initialEntries={["/forgot-password"]}>
            <Routes>
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/login" element={<div>Login Page</div>} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      </AntdApp>
    </QueryClientProvider>,
  );
};

describe("ForgotPasswordPage (UC-01.5)", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("handles 404 unregistered email and allows back from Step 2 to Step 1", async () => {
    const user = userEvent.setup();
    vi.spyOn(axiosClient, "post")
      .mockRejectedValueOnce({
        isAxiosError: true,
        response: { status: 404, data: { message: "Email chưa được đăng ký." } },
      })
      .mockResolvedValueOnce({ data: { success: true, message: "OTP sent" } });

    renderForgotPassword();

    await user.type(
      screen.getByLabelText("Email đã đăng ký"),
      "missing@stayhub.vn",
    );
    await user.click(screen.getByRole("button", { name: "Gửi mã OTP" }));

    expect(
      await screen.findByText("Email chưa được đăng ký."),
    ).toBeInTheDocument();

    await user.clear(screen.getByLabelText("Email đã đăng ký"));
    await user.type(
      screen.getByLabelText("Email đã đăng ký"),
      "owner@stayhub.vn",
    );
    await user.click(screen.getByRole("button", { name: "Gửi mã OTP" }));
    expect(await screen.findByLabelText("Mã OTP 6 chữ số")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Quay lại" }));
    expect(screen.getByLabelText("Email đã đăng ký")).toBeInTheDocument();
  });

  it("runs full 3-step OTP flow with cooldown, Step 3->2 back, password validation, and /login link", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const postSpy = vi
      .spyOn(axiosClient, "post")
      .mockResolvedValueOnce({ data: { success: true, message: "OTP sent 1" } })
      .mockRejectedValueOnce({
        isAxiosError: true,
        response: { status: 400, data: { message: "Mã OTP không đúng." } },
      })
      .mockResolvedValueOnce({ data: { success: true, message: "OTP sent 2" } })
      .mockResolvedValueOnce({
        data: { success: true, message: "Verified", resetToken: "reset-tok-9" },
      })
      .mockResolvedValueOnce({
        data: { success: true, message: "Verified", resetToken: "reset-tok-10" },
      })
      .mockResolvedValueOnce({
        data: { message: "Password reset successfully" },
      });

    renderForgotPassword();

    fireEvent.change(screen.getByLabelText("Email đã đăng ký"), {
      target: { value: "  owner@stayhub.vn  " },
    });
    fireEvent.click(screen.getByRole("button", { name: "Gửi mã OTP" }));

    await waitFor(() => {
      expect(postSpy).toHaveBeenNthCalledWith(1, "/otp/send", {
        email: "owner@stayhub.vn",
        purpose: "RESET",
      });
    });

    expect(await screen.findByLabelText("Mã OTP 6 chữ số")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Gửi lại mã \(/i }),
    ).toBeDisabled();

    // Invalid OTP on Step 2
    fireEvent.change(screen.getByLabelText("Mã OTP 6 chữ số"), {
      target: { value: "111111" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Xác thực OTP" }));
    expect(await screen.findByText("Mã OTP không đúng.")).toBeInTheDocument();

    // Wait 60s cooldown and resend
    await act(async () => {
      vi.advanceTimersByTime(60_000);
    });
    const resendBtn = screen.getByRole("button", { name: "Gửi lại mã OTP" });
    expect(resendBtn).toBeEnabled();
    fireEvent.click(resendBtn);
    await waitFor(() => expect(postSpy).toHaveBeenCalledTimes(3));
    await act(async () => {
      vi.advanceTimersByTime(500);
    });

    // Verify valid OTP -> Step 3
    const verifyOtpBtn = await screen.findByRole("button", {
      name: /Xác thực OTP/i,
    });
    fireEvent.change(screen.getByLabelText("Mã OTP 6 chữ số"), {
      target: { value: "123456" },
    });
    fireEvent.click(verifyOtpBtn);
    expect(await screen.findByLabelText("Mật khẩu mới")).toBeInTheDocument();

    // Back from Step 3 to Step 2 and re-verify
    fireEvent.click(screen.getByRole("button", { name: "Quay lại" }));
    expect(await screen.findByLabelText("Mã OTP 6 chữ số")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Xác thực OTP/i }));
    expect(await screen.findByLabelText("Mật khẩu mới")).toBeInTheDocument();

    // Weak / mismatched password blocked client-side
    fireEvent.change(screen.getByLabelText("Mật khẩu mới"), {
      target: { value: "abc" },
    });
    fireEvent.change(screen.getByLabelText("Xác nhận mật khẩu mới"), {
      target: { value: "abcd" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Đặt lại mật khẩu" }));
    expect(
      await screen.findByText(/Mật khẩu tối thiểu 6 ký tự/i),
    ).toBeInTheDocument();
    expect(postSpy).toHaveBeenCalledTimes(5);

    // Valid password submits POST /auth/reset-password with resetToken
    fireEvent.change(screen.getByLabelText("Mật khẩu mới"), {
      target: { value: "ResetPass1" },
    });
    fireEvent.change(screen.getByLabelText("Xác nhận mật khẩu mới"), {
      target: { value: "ResetPass1" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Đặt lại mật khẩu" }));

    await waitFor(() => {
      expect(postSpy).toHaveBeenNthCalledWith(6, "/auth/reset-password", {
        resetToken: "reset-tok-10",
        password: "ResetPass1",
      });
    });

    expect(
      await screen.findByText(/Đặt lại mật khẩu thành công/i),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Quay lại đăng nhập" }));
    expect(await screen.findByText("Login Page")).toBeInTheDocument();
  });
});
