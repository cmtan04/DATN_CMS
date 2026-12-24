import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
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

  render(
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
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      </AntdApp>
    </QueryClientProvider>,
  );
  return queryClient;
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

describe("LoginPage: locked account", () => {
  const request = {
    id: 5,
    message: "Tôi đã sửa",
    status: "PENDING",
    rejectReason: null as string | null,
    createdAt: "2026-12-23T04:00:00.000Z",
    decidedAt: null,
  };
  const lock = {
    reason: "Đăng nội dung sai" as string | null,
    lockedAt: "2026-12-23T03:00:00.000Z" as string | null,
    unlockRequest: null as typeof request | null,
  };
  const refusal = (status: number, data: object) =>
    Object.assign(new Error("refused"), {
      isAxiosError: true,
      config: { data: JSON.stringify({ password: "Secret123" }) },
      response: { status, data },
    });
  const locked = (changes: object = {}) =>
    refusal(401, {
      code: "AUTH_ACCOUNT_BLOCKED",
      message: "Tài khoản đã bị khóa",
      lock: { ...lock, ...changes },
    });
  const post = () => vi.mocked(axiosClient.post);
  const emailBox = () => screen.queryByPlaceholderText("admin@stayhub.vn hoặc tài khoản chủ cơ sở");
  const button = (name: string) => screen.getByRole("button", { name: new RegExp(name) });
  const box = () => screen.queryByLabelText("Lời nhắn cho quản trị viên");

  const signIn = async (error: unknown) => {
    vi.spyOn(axiosClient, "post").mockRejectedValueOnce(error);
    const client = renderLoginPage();
    fireEvent.change(emailBox()!, { target: { value: "owner@stayhub.vn" } });
    fireEvent.change(screen.getByPlaceholderText("Nhập mật khẩu"), { target: { value: "Secret123" } });
    fireEvent.click(button("Đăng nhập hệ thống"));
    return client;
  };
  const signInLocked = async (changes?: object) => {
    const client = await signIn(locked(changes));
    await screen.findByText(/bị khóa/);
    return client;
  };
  const ask = (message: string) => {
    fireEvent.change(box()!, { target: { value: message } });
    fireEvent.click(button("Gửi yêu cầu mở khóa"));
  };

  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("shows why instead of the form, keeping nothing in the browser", async () => {
    await signInLocked();
    expect(screen.getByText(/Đăng nội dung sai/)).toBeInTheDocument();
    expect(screen.getByText(/Tài khoản bị khóa từ 23\/12\/2026/)).toBeInTheDocument();
    expect(emailBox()).toBeNull();
    expect(screen.queryByText("Tài khoản đã bị khóa")).toBeNull();
    expect(screen.getByRole("region", { name: "Tài khoản bị khóa" })).toHaveFocus();
    expect(JSON.stringify({ ...localStorage, ...sessionStorage })).toBe("{}");
  });

  it("says so when no reason or time was saved", async () => {
    await signInLocked({ reason: null, lockedAt: null });
    expect(screen.getByText(/Không có lý do được lưu/)).toBeInTheDocument();
    expect(screen.getByText("Tài khoản đang bị khóa")).toBeInTheDocument();
  });

  it.each([
    ["a wrong password", { code: "AUTH_INVALID_CREDENTIALS", message: "Sai thông tin" }],
    ["an answer without the lock", { code: "AUTH_ACCOUNT_BLOCKED", message: "Sai thông tin" }],
  ])("keeps the form after %s", async (_, data) => {
    await signIn(refusal(401, data));
    expect(await screen.findByText("Sai thông tin")).toBeInTheDocument();
    expect(emailBox()).toHaveValue("owner@stayhub.vn");
    expect(box()).toBeNull();
  });

  it("sends one trimmed message, then waits, without caching the password", async () => {
    const client = await signInLocked();
    expect(box()).toHaveAttribute("maxlength", "1000");
    post().mockResolvedValueOnce({ data: request });
    ask("  Tôi đã sửa ");
    fireEvent.click(button("Gửi yêu cầu mở khóa"));
    expect(await screen.findByText(/Đang chờ quản trị viên/)).toBeInTheDocument();
    expect(box()).toBeNull();
    expect(post().mock.calls.slice(1)).toEqual([
      [
        "/auth/unlock-requests",
        { email: "owner@stayhub.vn", password: "Secret123", message: "Tôi đã sửa" },
      ],
    ]);
    expect(client.getMutationCache().getAll()).toEqual([]);
    expect(JSON.stringify(client.getQueryCache().getAll().map(({ state }) => state))).not.toContain("Secret123");
  });

  it("asks for a message", async () => {
    await signInLocked();
    ask("   ");
    expect(await screen.findByText("Vui lòng nhập lời nhắn.")).toBeInTheDocument();
    expect(post()).toHaveBeenCalledTimes(1);
  });

  it("shows why the last request was rejected, and lets them ask again", async () => {
    await signInLocked({
      unlockRequest: { ...request, status: "REJECTED", rejectReason: "Chưa đủ" },
    });
    expect(screen.getByText(/Chưa đủ/)).toBeInTheDocument();
    expect(screen.getByText(/Tôi đã sửa/)).toBeInTheDocument();
    expect(box()).toHaveValue("");
  });

  it.each([
    ["the reason given", refusal(409, { message: "Tài khoản này không bị khóa" }), /Tài khoản này không bị khóa/],
    ["that the outcome is unknown", new Error("Network Error"), /Chưa rõ kết quả/],
  ])("shows %s when sending fails, and keeps the message", async (_, error, text) => {
    const client = await signInLocked();
    post().mockRejectedValueOnce(error);
    ask("Xin mở");
    expect(await screen.findByText(text)).toBeInTheDocument();
    expect(box()).toHaveValue("Xin mở");
    expect(client.getMutationCache().getAll()).toEqual([]);
  });

  it("does not offer again a message that was sent without an answer", async () => {
    await signInLocked();
    post().mockRejectedValueOnce(Object.assign(new Error("Network Error"), { isAxiosError: true }));
    ask("Xin mở");
    await screen.findByText(/Chưa rõ kết quả/);
    for (const unlockRequest of [request, { ...request, status: "REJECTED", rejectReason: "Chưa đủ" }]) {
      post().mockRejectedValueOnce(locked({ unlockRequest }));
      fireEvent.click(button("Kiểm tra lại"));
      await screen.findByText(unlockRequest.rejectReason ? /Chưa đủ/ : /Đang chờ quản trị viên/);
    }
    expect(box()).toHaveValue("");
  });

  it("allows nothing else while sending or checking", async () => {
    await signInLocked();
    let refuse: (error: unknown) => void = () => undefined;
    const pending = () => post().mockReturnValueOnce(new Promise((_, reject) => (refuse = reject)));
    pending();
    ask("Xin mở");
    await waitFor(() => expect(button("Dùng tài khoản khác")).toBeDisabled());
    expect(button("Kiểm tra lại")).toBeDisabled();
    refuse(refusal(409, { message: "Chưa được" }));
    await waitFor(() => expect(button("Kiểm tra lại")).toBeEnabled());
    pending();
    fireEvent.click(button("Kiểm tra lại"));
    await waitFor(() => expect(button("Gửi yêu cầu mở khóa")).toBeDisabled());
    expect(button("Dùng tài khoản khác")).toBeDisabled();
    refuse(locked());
    await waitFor(() => expect(button("Dùng tài khoản khác")).toBeEnabled());
  });

  it("enters the CMS once unlocked", async () => {
    await signInLocked();
    post().mockResolvedValueOnce({ data: { accessToken: "a", refreshToken: "r" } });
    vi.spyOn(axiosClient, "get").mockResolvedValueOnce({
      data: { id: 2, email: "owner@stayhub.vn", userRole: 1 },
    });
    fireEvent.click(button("Kiểm tra lại"));
    expect(await screen.findByText("Owner Dashboard")).toBeInTheDocument();
    expect(post().mock.calls[1]).toEqual(post().mock.calls[0]);
  });

  it("shows the newest state when still locked", async () => {
    await signInLocked({ unlockRequest: request });
    post().mockRejectedValueOnce(
      locked({ unlockRequest: { ...request, status: "REJECTED", rejectReason: "Chưa đủ" } }),
    );
    fireEvent.click(button("Kiểm tra lại"));
    expect(await screen.findByText(/Chưa đủ/)).toBeInTheDocument();
    expect(screen.getByText("Tài khoản vẫn đang bị khóa.")).toBeInTheDocument();
  });

  it("returns to the form when refused for another reason", async () => {
    await signInLocked();
    post().mockRejectedValueOnce(refusal(401, { message: "Sai thông tin" }));
    fireEvent.click(button("Kiểm tra lại"));
    expect(await screen.findByText("Sai thông tin")).toBeInTheDocument();
    expect(emailBox()).toHaveValue("owner@stayhub.vn");
    expect(screen.getByPlaceholderText("Nhập mật khẩu")).toHaveValue("");
    await waitFor(() => expect(emailBox()).toHaveFocus());
  });

  it.each([
    ["too many tries", refusal(429, { message: "Thử lại sau" })],
    ["no answer", Object.assign(new Error("Thử lại sau"), { isAxiosError: true })],
  ])("stays after %s", async (_, error) => {
    await signInLocked();
    post().mockRejectedValueOnce(error);
    fireEvent.click(button("Kiểm tra lại"));
    expect(await screen.findByText("Thử lại sau")).toBeInTheDocument();
    expect(screen.getByText(/Đăng nội dung sai/)).toBeInTheDocument();
  });

  it("forgets the account on leaving it", async () => {
    await signInLocked();
    post().mockRejectedValueOnce(refusal(429, { message: "Thử lại sau" }));
    fireEvent.click(button("Kiểm tra lại"));
    await screen.findByText("Thử lại sau");
    fireEvent.click(button("Dùng tài khoản khác"));
    expect(emailBox()).toHaveValue("");
    expect(screen.getByPlaceholderText("Nhập mật khẩu")).toHaveValue("");
    expect(screen.queryByText(/Đăng nội dung sai|Thử lại sau/)).toBeNull();
    await waitFor(() => expect(emailBox()).toHaveFocus());
  });
});
