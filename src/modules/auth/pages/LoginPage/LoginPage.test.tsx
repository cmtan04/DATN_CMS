import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App as AntdApp } from "antd";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { axiosClient } from "@shared/services";
import { AuthProvider } from "../../providers/AuthProvider";
import { LoginPage } from "./index";

const renderLoginPage = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <AntdApp>
        <AuthProvider>
          <MemoryRouter initialEntries={["/login"]}>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route
                path="/admin/dashboard"
                element={<div>Admin Dashboard</div>}
              />
              <Route
                path="/owner/dashboard"
                element={<div>Owner Dashboard</div>}
              />
              <Route
                path="/forgot-password"
                element={<div>Forgot Password Page</div>}
              />
              <Route
                path="/register-owner"
                element={<div>Owner Register Page</div>}
              />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      </AntdApp>
    </QueryClientProvider>,
  );
};

describe("LoginPage (UC-01.1)", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("redirects Admin to /admin/dashboard and sends audience 'cms'", async () => {
    const user = userEvent.setup();
    const postSpy = vi.spyOn(axiosClient, "post").mockResolvedValueOnce({
      data: { accessToken: "admin-tok", refreshToken: "admin-ref" },
    });
    vi.spyOn(axiosClient, "get").mockResolvedValueOnce({
      data: {
        id: 1,
        email: "admin@stayhub.vn",
        userRole: 0,
        profile: { fullName: "Quản trị viên", phoneNumber: "0900000001" },
      },
    });

    renderLoginPage();

    await user.type(
      screen.getByPlaceholderText("admin@stayhub.vn hoặc tài khoản chủ cơ sở"),
      "admin@stayhub.vn",
    );
    await user.type(screen.getByPlaceholderText("Nhập mật khẩu"), "Password1");
    await user.click(screen.getByRole("button", { name: "Đăng nhập hệ thống" }));

    expect(await screen.findByText("Admin Dashboard")).toBeInTheDocument();
    expect(postSpy).toHaveBeenCalledWith(
      "/auth/sign-in",
      expect.objectContaining({ audience: "cms" }),
    );
  });

  it("redirects Owner to /owner/dashboard", async () => {
    const user = userEvent.setup();
    vi.spyOn(axiosClient, "post").mockResolvedValueOnce({
      data: { accessToken: "owner-tok", refreshToken: "owner-ref" },
    });
    vi.spyOn(axiosClient, "get").mockResolvedValueOnce({
      data: {
        id: 2,
        email: "owner@stayhub.vn",
        userRole: 1,
        profile: { fullName: "Chủ cơ sở", phoneNumber: "0912345678" },
      },
    });

    renderLoginPage();

    await user.type(
      screen.getByPlaceholderText("admin@stayhub.vn hoặc tài khoản chủ cơ sở"),
      "owner@stayhub.vn",
    );
    await user.type(screen.getByPlaceholderText("Nhập mật khẩu"), "Password1");
    await user.click(screen.getByRole("button", { name: "Đăng nhập hệ thống" }));

    expect(await screen.findByText("Owner Dashboard")).toBeInTheDocument();
  });

  it("keeps Customer on /login with alert and leaves localStorage empty", async () => {
    const user = userEvent.setup();
    vi.spyOn(axiosClient, "post").mockResolvedValueOnce({
      data: { accessToken: "cust-tok", refreshToken: "cust-ref" },
    });
    vi.spyOn(axiosClient, "get").mockResolvedValueOnce({
      data: {
        id: 3,
        email: "customer@stayhub.vn",
        userRole: 2,
        profile: { fullName: "Khách", phoneNumber: "0912345678" },
      },
    });

    renderLoginPage();

    await user.type(
      screen.getByPlaceholderText("admin@stayhub.vn hoặc tài khoản chủ cơ sở"),
      "customer@stayhub.vn",
    );
    await user.type(screen.getByPlaceholderText("Nhập mật khẩu"), "Password1");
    await user.click(screen.getByRole("button", { name: "Đăng nhập hệ thống" }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toBeInTheDocument();
    });
    expect(
      screen.getByRole("heading", { name: "StayHub CMS" }),
    ).toBeInTheDocument();
    expect(localStorage.getItem("accessToken")).toBeNull();
    expect(localStorage.getItem("refreshToken")).toBeNull();
  });

  it("shows backend error Alert when credentials are rejected (401/403)", async () => {
    const user = userEvent.setup();
    vi.spyOn(axiosClient, "post").mockRejectedValueOnce({
      isAxiosError: true,
      response: {
        status: 401,
        data: { message: "Email hoặc mật khẩu không đúng." },
      },
    });

    renderLoginPage();

    await user.type(
      screen.getByPlaceholderText("admin@stayhub.vn hoặc tài khoản chủ cơ sở"),
      "wrong@stayhub.vn",
    );
    await user.type(screen.getByPlaceholderText("Nhập mật khẩu"), "Wrong123");
    await user.click(screen.getByRole("button", { name: "Đăng nhập hệ thống" }));

    expect(
      await screen.findByText("Email hoặc mật khẩu không đúng."),
    ).toBeInTheDocument();
  });
});
