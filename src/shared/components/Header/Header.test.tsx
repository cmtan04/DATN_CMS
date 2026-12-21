import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App as AntdApp } from "antd";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ThemeProvider } from "@app/providers";
import { AuthContext, type AuthContextValue } from "@modules/auth/context/authContext";
import { axiosClient } from "@shared/services";
import { Header } from "./index";

const renderHeader = (onOpenAccountSettings = vi.fn()) => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  vi.spyOn(axiosClient, "get").mockResolvedValue({ data: { items: [], unreadCount: 0 } });

  const authValue: AuthContextValue = {
    user: {
      id: 5,
      email: "owner@stayhub.vn",
      userRole: 1,
      profile: {
        fullName: "Nguyễn Chủ Phòng",
        phoneNumber: "0912345678",
        avatarUrl: "https://cdn.example.com/a.png",
      },
    },
    accessToken: "tok",
    isAuthenticated: true,
    isBootstrapping: false,
    isSigningIn: false,
    authError: "",
    setUser: vi.fn(),
    signIn: vi.fn(),
    signOut: vi.fn(),
    clearError: vi.fn(),
  };

  return {
    onOpenAccountSettings,
    ...render(
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <AntdApp>
            <AuthContext.Provider value={authValue}>
              <MemoryRouter initialEntries={["/owner/dashboard"]}>
                <Header onOpenAccountSettings={onOpenAccountSettings} />
              </MemoryRouter>
            </AuthContext.Provider>
          </AntdApp>
        </ThemeProvider>
      </QueryClientProvider>,
    ),
  };
};

describe("Header account settings trigger (UC-01.3 & UC-01.4)", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("renders user.profile.fullName, role pill, and opens account settings", async () => {
    const user = userEvent.setup();
    const { onOpenAccountSettings } = renderHeader();

    expect(screen.getByText("Nguyễn Chủ Phòng")).toBeInTheDocument();
    expect(screen.getByText("Chủ cơ sở", { selector: ".cms-header__role-pill" })).toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: /Tài khoản cá nhân/i }),
    );
    expect(onOpenAccountSettings).toHaveBeenCalledTimes(1);
  });
});
