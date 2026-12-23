import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { App } from "antd";
import { beforeEach, expect, it, vi } from "vitest";
import { axiosClient } from "@shared/services";
import { UnlockRequestPanel } from ".";

const get = vi.spyOn(axiosClient, "get");
const post = vi.spyOn(axiosClient, "post");

const locked = {
  isLocked: true,
  lockReason: "Ảnh không đúng thực tế",
  lockedAt: "2026-12-23T03:00:00.000Z",
  unlockRequest: null,
};
const request = {
  id: 5,
  message: "Tôi đã thay ảnh",
  status: "PENDING",
  rejectReason: null,
  createdAt: "2026-12-23T04:00:00.000Z",
  decidedAt: null,
};
const show = (detail: object) => get.mockResolvedValue({ data: { ...locked, ...detail } });

const Panel = ({ id }: { id: string }) => <UnlockRequestPanel key={id} locationId={id} />;
const renderPanel = () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrap = (id: string) => (
    <QueryClientProvider client={client}>
      <App>
        <Panel id={id} />
      </App>
    </QueryClientProvider>
  );
  const view = render(wrap("5"));
  return (id: string) => view.rerender(wrap(id));
};
const box = () => screen.findByLabelText<HTMLTextAreaElement>("Lời nhắn cho quản trị viên");
const button = () => screen.getByRole("button", { name: /Gửi yêu cầu mở khóa/ });
const conflict = (message: string) =>
  Object.assign(new Error(), { isAxiosError: true, response: { status: 409, data: { message } } });

beforeEach(() => vi.clearAllMocks());

it("shows the reason, sends one trimmed message and then waits", async () => {
  show({});
  renderPanel();
  fireEvent.change(await box(), { target: { value: "  Tôi đã thay ảnh " } });
  expect(screen.getByText(/Ảnh không đúng thực tế/)).toBeInTheDocument();
  expect(get).toHaveBeenCalledWith("/owner/location/5");

  post.mockResolvedValue({ data: request });
  show({ unlockRequest: request });
  fireEvent.click(button());
  fireEvent.click(button());
  expect(await screen.findByText(/Đang chờ quản trị viên/)).toBeInTheDocument();
  expect(screen.getByText("Tôi đã thay ảnh")).toBeInTheDocument();
  expect(screen.queryByLabelText("Lời nhắn cho quản trị viên")).toBeNull();
  expect(post.mock.calls).toEqual([
    ["/owner/location/5/unlock-requests", { message: "Tôi đã thay ảnh" }],
  ]);
});

it("asks for a message and accepts at most 1000 characters", async () => {
  show({ lockReason: null, lockedAt: null });
  renderPanel();
  expect(await box()).toHaveAttribute("maxlength", "1000");
  expect(screen.getByText(/Không có lý do được lưu/)).toBeInTheDocument();
  fireEvent.change(await box(), { target: { value: "   " } });
  fireEvent.click(button());
  expect(await screen.findByText("Vui lòng nhập lời nhắn.")).toBeInTheDocument();
  expect(post).not.toHaveBeenCalled();
});

it("shows why the last request was rejected and lets the owner ask again", async () => {
  show({ unlockRequest: { ...request, status: "REJECTED", rejectReason: "Vẫn còn ảnh cũ" } });
  renderPanel();
  expect(await screen.findByText(/Vẫn còn ảnh cũ/)).toBeInTheDocument();
  expect(await box()).toHaveValue("");
});

it("reads the location again when the API refuses, and keeps the message", async () => {
  show({});
  renderPanel();
  fireEvent.change(await box(), { target: { value: "Xin mở" } });
  post.mockRejectedValue(conflict("Địa điểm này không bị khóa"));
  fireEvent.click(button());
  expect(await screen.findByText("Địa điểm này không bị khóa")).toBeInTheDocument();
  await waitFor(() => expect(get).toHaveBeenCalledTimes(2));
  expect(await box()).toHaveValue("Xin mở");

  show({ isLocked: false });
  fireEvent.click(button());
  expect(await screen.findByText(/đã được mở khóa/)).toBeInTheDocument();
  expect(screen.queryByLabelText("Lời nhắn cho quản trị viên")).toBeNull();
});

it("does not carry a message or a reason to another location", async () => {
  show({});
  const open = renderPanel();
  fireEvent.change(await box(), { target: { value: "Của địa điểm 5" } });
  show({ lockReason: "Lý do khác" });
  open("6");
  expect(screen.queryByText(/Ảnh không đúng thực tế/)).toBeNull();
  expect(await box()).toHaveValue("");
  expect(screen.getByText(/Lý do khác/)).toBeInTheDocument();
});

it("offers to read again when the state could not be read", async () => {
  get.mockRejectedValue(new Error("mạng"));
  renderPanel();
  const retry = await screen.findByRole("button", { name: "Thử lại" });
  show({});
  fireEvent.click(retry);
  expect(await box()).toBeInTheDocument();
});

it("sends nothing more until the state could be read after a lost answer", async () => {
  show({});
  renderPanel();
  fireEvent.change(await box(), { target: { value: "Tôi đã thay ảnh" } });
  post.mockRejectedValue(new Error("Network Error"));
  get.mockRejectedValue(new Error("Network Error"));
  fireEvent.click(button());
  const retry = await screen.findByRole("button", { name: "Thử lại" });
  expect(button()).toBeDisabled();
  show({ unlockRequest: request });
  fireEvent.click(retry);
  expect(await screen.findByText(/Đang chờ quản trị viên/)).toBeInTheDocument();
  expect(post).toHaveBeenCalledTimes(1);
});
