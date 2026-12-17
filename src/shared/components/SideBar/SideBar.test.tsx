import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App as AntdApp } from "antd";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AuthContext, type AuthContextValue } from "@modules/auth/context/authContext";
import { axiosClient } from "@shared/services";
import { SideBar } from "./index";

const renderSideBar = (collapsed: boolean, onOpenAccountSettings = vi.fn()) => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  vi.spyOn(axiosClient, "get").mockResolvedValue({ data: [] });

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
        <AntdApp>
          <AuthContext.Provider value={authValue}>
            <MemoryRouter initialEntries={["/owner/dashboard"]}>
              <SideBar
                collapsed={collapsed}
                onToggleCollapse={vi.fn()}
                onOpenAccountSettings={onOpenAccountSettings}
              />
            </MemoryRouter>
          </AuthContext.Provider>
        </AntdApp>
      </QueryClientProvider>,
    ),
  };
};

describe("SideBar account settings trigger (UC-01.3 & UC-01.4)", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("renders user.profile.fullName and opens account settings when expanded", async () => {
    const user = userEvent.setup();
    const { onOpenAccountSettings } = renderSideBar(false);

    expect(screen.getByText("Nguyễn Chủ Phòng")).toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: /Tài khoản cá nhân/i }),
    );
    expect(onOpenAccountSettings).toHaveBeenCalledTimes(1);
  });

  it("opens account settings when collapsed avatar trigger is clicked", async () => {
    const user = userEvent.setup();
    const { onOpenAccountSettings } = renderSideBar(true);

    await user.click(
      screen.getByRole("button", { name: /Tài khoản cá nhân/i }),
    );
    expect(onOpenAccountSettings).toHaveBeenCalledTimes(1);
  });
});
