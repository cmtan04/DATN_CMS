import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { AuthContext, type AuthContextValue } from "@modules/auth/context/authContext";
import { SideBar } from "./index";

const renderSideBar = (collapsed: boolean, onToggleCollapse = vi.fn()) => {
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
    onToggleCollapse,
    ...render(
      <AuthContext.Provider value={authValue}>
        <MemoryRouter initialEntries={["/owner/dashboard"]}>
          <SideBar collapsed={collapsed} onToggleCollapse={onToggleCollapse} />
        </MemoryRouter>
      </AuthContext.Provider>,
    ),
  };
};

describe("SideBar navigation and collapse", () => {
  it("renders owner navigation menu items when expanded", () => {
    renderSideBar(false);

    expect(screen.getByText("StayHub CMS")).toBeInTheDocument();
    expect(screen.getByText("Dashboard")).toBeInTheDocument();
    expect(screen.getByText("Quản lý địa điểm")).toBeInTheDocument();
  });

  it("calls onToggleCollapse when collapse button is clicked", async () => {
    const user = userEvent.setup();
    const { onToggleCollapse } = renderSideBar(false);

    await user.click(screen.getByRole("button", { name: /Thu gọn sidebar/i }));
    expect(onToggleCollapse).toHaveBeenCalledTimes(1);
  });
});
