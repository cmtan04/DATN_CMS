import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, renderHook, waitFor } from "@testing-library/react";
import AxiosMockAdapter from "axios";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useNotificationStream } from "@modules/notifications";
import { axiosClient } from "@shared/services";
import { authApi } from "../api/auth.api";
import { useAuth } from "../hooks";
import { AuthProvider } from "./AuthProvider";

describe("AuthProvider & axiosClient session lifecycle (UC-01.1 & UC-01.2)", () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
      },
    });
  });

  afterEach(() => {
    localStorage.clear();
    queryClient.clear();
  });

  const createWrapper = () => {
    return function Wrapper({ children }: { children: ReactNode }) {
      return (
        <QueryClientProvider client={queryClient}>
          <AuthProvider>{children}</AuthProvider>
        </QueryClientProvider>
      );
    };
  };

  it("sends audience 'cms' on signIn and persists normalized user profile", async () => {
    const postSpy = vi.spyOn(axiosClient, "post").mockResolvedValueOnce({
      data: {
        accessToken: "cms-access-1",
        refreshToken: "cms-refresh-1",
      },
    });
    const getSpy = vi.spyOn(axiosClient, "get").mockResolvedValueOnce({
      data: {
        id: 10,
        email: "owner@stayhub.vn",
        userRole: 1,
        status: 1,
        ownerRequestStatus: 2,
        profile: {
          fullName: "Chủ Cơ Sở A",
          phoneNumber: "0912345678",
          avatarUrl: "https://cdn.example.com/avatar.png",
        },
      },
    });

    const { result } = renderHook(() => useAuth(), {
      wrapper: createWrapper(),
    });

    await act(async () => {
      await result.current.signIn({
        email: "  owner@stayhub.vn ",
        password: "Password1",
      });
    });

    expect(postSpy).toHaveBeenCalledWith(
      "/auth/sign-in",
      expect.objectContaining({
        email: "owner@stayhub.vn",
        password: "Password1",
        audience: "cms",
      }),
    );
    expect(getSpy).toHaveBeenCalledWith("/users/me");
    expect(localStorage.getItem("accessToken")).toBe("cms-access-1");
    expect(localStorage.getItem("refreshToken")).toBe("cms-refresh-1");
    expect(result.current.accessToken).toBe("cms-access-1");
    expect(result.current.user?.profile?.fullName).toBe("Chủ Cơ Sở A");
    expect(result.current.isAuthenticated).toBe(true);
  });

  it("purges tokens immediately and rejects when Customer role logs in", async () => {
    vi.spyOn(axiosClient, "post").mockResolvedValueOnce({
      data: {
        accessToken: "leak-token",
        refreshToken: "leak-refresh",
      },
    });
    vi.spyOn(axiosClient, "get").mockResolvedValueOnce({
      data: {
        id: 99,
        email: "customer@stayhub.vn",
        userRole: 2,
        profile: {
          fullName: "Khách Hàng",
          phoneNumber: "0912345678",
        },
      },
    });

    const { result } = renderHook(() => useAuth(), {
      wrapper: createWrapper(),
    });

    await expect(
      act(async () => {
        await result.current.signIn({
          email: "customer@stayhub.vn",
          password: "Password1",
        });
      }),
    ).rejects.toThrow();

    expect(localStorage.getItem("accessToken")).toBeNull();
    expect(localStorage.getItem("refreshToken")).toBeNull();
    expect(result.current.user).toBeNull();
    expect(result.current.accessToken).toBeNull();
    expect(result.current.isAuthenticated).toBe(false);
    await waitFor(() => {
      expect(result.current.authError).toMatch(/quyền/i);
    });
  });

  it("calls POST /auth/logout with refreshToken and clears local state & queryClient on signOut", async () => {
    localStorage.setItem("accessToken", "cms-access-1");
    localStorage.setItem("refreshToken", "cms-refresh-1");
    queryClient.setQueryData(["owner", "locations"], [{ id: 1 }]);

    vi.spyOn(axiosClient, "get").mockResolvedValueOnce({
      data: {
        id: 1,
        email: "admin@stayhub.vn",
        userRole: 0,
        profile: { fullName: "Admin", phoneNumber: "0900000001" },
      },
    });
    const logoutSpy = vi
      .spyOn(authApi, "logout")
      .mockResolvedValueOnce({ message: "Logged out successfully" });

    const { result } = renderHook(() => useAuth(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isAuthenticated).toBe(true));

    await act(async () => {
      await result.current.signOut();
    });

    expect(logoutSpy).toHaveBeenCalledWith("cms-refresh-1");
    expect(localStorage.getItem("accessToken")).toBeNull();
    expect(localStorage.getItem("refreshToken")).toBeNull();
    expect(result.current.user).toBeNull();
    expect(result.current.accessToken).toBeNull();
    expect(queryClient.getQueryData(["owner", "locations"])).toBeUndefined();
  });

  it("still clears tokens, user state, and queryClient when POST /auth/logout fails", async () => {
    localStorage.setItem("accessToken", "expired-access");
    localStorage.setItem("refreshToken", "expired-refresh");
    queryClient.setQueryData(["admin", "users"], [{ id: 2 }]);

    vi.spyOn(axiosClient, "get").mockResolvedValueOnce({
      data: {
        id: 1,
        email: "admin@stayhub.vn",
        userRole: 0,
        profile: { fullName: "Admin", phoneNumber: "0900000001" },
      },
    });
    vi.spyOn(authApi, "logout").mockRejectedValueOnce(new Error("401"));

    const { result } = renderHook(() => useAuth(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isAuthenticated).toBe(true));

    await act(async () => {
      await result.current.signOut();
    });

    expect(localStorage.getItem("accessToken")).toBeNull();
    expect(localStorage.getItem("refreshToken")).toBeNull();
    expect(result.current.user).toBeNull();
    expect(result.current.accessToken).toBeNull();
    expect(queryClient.getQueryData(["admin", "users"])).toBeUndefined();
  });

  it("performs single-flight refresh on concurrent 401s and tears down session when refresh fails", async () => {
    localStorage.setItem("accessToken", "old-token");
    localStorage.setItem("refreshToken", "valid-refresh");
    queryClient.setQueryData(["cached-data"], { ok: true });

    const originalAdapter = axiosClient.defaults.adapter;
    let refreshCalls = 0;

    const axiosPostSpy = vi
      .spyOn(AxiosMockAdapter, "post")
      .mockImplementation(async (url: string) => {
        if (url.endsWith("/auth/refresh-token")) {
          refreshCalls += 1;
          return { data: { accessToken: "new-token-2" } };
        }
        throw new Error(`Unexpected Axios.post: ${url}`);
      });

    axiosClient.defaults.adapter = async (config) => {
      if (config.url === "/users/me") {
        return {
          data: {
            id: 1,
            email: "admin@stayhub.vn",
            userRole: 0,
            profile: { fullName: "Admin", phoneNumber: "0900000001" },
          },
          status: 200,
          statusText: "OK",
          headers: {},
          config,
        };
      }

      const authHeader = String(config.headers?.Authorization ?? "");
      if (authHeader === "Bearer old-token") {
        const err = Object.assign(new Error("Unauthorized"), {
          config,
          response: { status: 401, data: { message: "Expired" } },
          isAxiosError: true,
        });
        throw err;
      }

      return {
        data: { ok: true },
        status: 200,
        statusText: "OK",
        headers: {},
        config,
      };
    };

    try {
      const { result } = renderHook(() => useAuth(), {
        wrapper: createWrapper(),
      });

      await waitFor(() => expect(result.current.isAuthenticated).toBe(true));

      const [r1, r2] = await Promise.all([
        axiosClient.get("/owner/bookings"),
        axiosClient.get("/owner/locations"),
      ]);

      expect(r1.data).toEqual({ ok: true });
      expect(r2.data).toEqual({ ok: true });
      expect(refreshCalls).toBe(1);
      expect(localStorage.getItem("accessToken")).toBe("new-token-2");
      await waitFor(() =>
        expect(result.current.accessToken).toBe("new-token-2"),
      );

      // Now simulate refresh token failure -> session expired cleanup
      axiosPostSpy.mockRejectedValueOnce(new Error("Refresh revoked"));
      axiosClient.defaults.adapter = async (config) => {
        throw Object.assign(new Error("Unauthorized"), {
          config,
          response: { status: 401, data: { message: "Expired" } },
          isAxiosError: true,
        });
      };

      await expect(axiosClient.get("/owner/bookings")).rejects.toThrow();

      await waitFor(() => {
        expect(result.current.user).toBeNull();
        expect(result.current.accessToken).toBeNull();
      });
      expect(localStorage.getItem("accessToken")).toBeNull();
      expect(localStorage.getItem("refreshToken")).toBeNull();
      expect(queryClient.getQueryData(["cached-data"])).toBeUndefined();
    } finally {
      axiosClient.defaults.adapter = originalAdapter;
    }
  });

  it("closes EventSource on logout and reconnects when accessToken rotates", async () => {
    const closeSpy = vi.fn();
    const createdUrls: string[] = [];
    const OriginalEventSource = window.EventSource;
    const originalAdapter = axiosClient.defaults.adapter;

    class MockEventSource {
      url: string;
      onmessage: ((event: MessageEvent<string>) => void) | null = null;
      close = closeSpy;
      constructor(url: string) {
        this.url = url;
        createdUrls.push(url);
      }
    }
    window.EventSource = MockEventSource as unknown as typeof EventSource;

    try {
      localStorage.setItem("accessToken", "sse-token-1");
      localStorage.setItem("refreshToken", "sse-refresh-1");

      vi.spyOn(AxiosMockAdapter, "post").mockResolvedValueOnce({
        data: { accessToken: "sse-token-2" },
      });

      axiosClient.defaults.adapter = async (config) => {
        if (config.url === "/users/me") {
          return {
            data: {
              id: 7,
              email: "owner@stayhub.vn",
              userRole: 1,
              profile: { fullName: "Owner", phoneNumber: "0912345678" },
            },
            status: 200,
            statusText: "OK",
            headers: {},
            config,
          };
        }
        if (config.headers?.Authorization === "Bearer sse-token-1") {
          throw Object.assign(new Error("Unauthorized"), {
            config,
            response: { status: 401, data: { message: "Expired" } },
            isAxiosError: true,
          });
        }
        return {
          data: { ok: true },
          status: 200,
          statusText: "OK",
          headers: {},
          config,
        };
      };
      vi.spyOn(authApi, "logout").mockResolvedValueOnce({ message: "ok" });

      function StreamHarness() {
        const { isAuthenticated, user, accessToken, signOut } = useAuth();
        useNotificationStream({
          accessToken,
          enabled: isAuthenticated,
          userId: user?.id,
        });
        return (
          <button type="button" onClick={() => void signOut()}>
            Logout
          </button>
        );
      }

      const { getByRole } = render(
        <QueryClientProvider client={queryClient}>
          <AuthProvider>
            <StreamHarness />
          </AuthProvider>
        </QueryClientProvider>,
      );

      await waitFor(() =>
        expect(createdUrls.some((u) => u.includes("token=sse-token-1"))).toBe(
          true,
        ),
      );

      await axiosClient.get("/owner/locations");
      await waitFor(() =>
        expect(createdUrls.some((u) => u.includes("token=sse-token-2"))).toBe(
          true,
        ),
      );

      await act(async () => {
        getByRole("button", { name: "Logout" }).click();
      });

      await waitFor(() => expect(closeSpy).toHaveBeenCalled());
    } finally {
      axiosClient.defaults.adapter = originalAdapter;
      window.EventSource = OriginalEventSource;
    }
  });
});
