import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { axiosClient } from "@shared/services";
import { renderAdmin } from "../../../bookings/testUtils";
import { AdminUnlockRequestsPage } from ".";

const get = vi.spyOn(axiosClient, "get");
const patch = vi.spyOn(axiosClient, "patch");

const rowOf = (id: number, name: string, changes: object = {}) => ({
  id,
  message: `Lời nhắn ${id}`,
  status: "PENDING",
  rejectReason: null,
  createdAt: "2026-12-23T04:00:00.000Z",
  decidedAt: null,
  location: { id: id * 10, name, isLocked: true, lockReason: "Ảnh sai", lockedAt: null },
  owner: { id: 9, fullName: "Trần Chủ", email: "chu@example.test", phoneNumber: "0900000009" },
  ...changes,
});
const detail = {
  id: 10,
  name: "Nhà A",
  description: "Mô tả hiện tại",
  price: 100,
  isLocked: true,
  lockReason: "Sai ảnh bìa",
  isActive: false,
  createdAt: "2026-12-20T03:00:00.000Z",
  address: { fullAddress: "1 Phố Huế" },
  type: null,
  media: [
    { id: 1, type: "image", url: "https://img.test/1.jpg", displayOrder: 1 },
    { id: 2, type: "video", url: "https://img.test/2.mp4", displayOrder: 2 },
  ],
  services: [{ serviceId: 1, name: "Wi-Fi", isFree: true, isActive: true }],
};

let rows: object[];
let totalPages = 1;
/** Without the calls that only count, for the tabs. */
const listCalls = () =>
  get.mock.calls
    .filter(([url]) => url === "/admin/location-unlock-requests")
    .map(([, config]) => config?.params)
    .filter(({ limit }) => limit !== 1);
const open = (url = "/admin/unlock-requests") => renderAdmin(<AdminUnlockRequestsPage />, url);
const row = (name: RegExp) => screen.findByRole("row", { name });
const conflict = Object.assign(new Error(), {
  isAxiosError: true,
  response: { status: 409, data: { message: "Yêu cầu này đã được xử lý" } },
});

beforeEach(() => {
  vi.clearAllMocks();
  rows = [rowOf(1, "Nhà A"), rowOf(2, "Nhà B")];
  totalPages = 1;
  get.mockImplementation(async (url, config) =>
    url === "/admin/location-unlock-requests"
      ? {
          data: {
            data: rows,
            meta: { page: Number(config?.params?.page), limit: 10, total: rows.length, totalPages },
            pendingCount: 12,
          },
        }
      : { data: detail },
  );
});

it("shows the waiting requests first, with who asks and why it is locked", async () => {
  open();
  const first = await row(/Nhà A/);
  for (const text of ["Ảnh sai", "Trần Chủ", "chu@example.test", "0900000009", "Lời nhắn 1"])
    expect(within(first).getByText(new RegExp(text))).toBeInTheDocument();
  expect(await screen.findByText(/12 đang chờ/)).toBeInTheDocument();
  expect(listCalls()[0]).toEqual({ page: 1, limit: 10, status: "PENDING", search: undefined });
});

it("shows everything on request, without actions on what is decided", async () => {
  rows = [rowOf(3, "Nhà C", { status: "REJECTED", rejectReason: "Còn ảnh cũ" }), rowOf(4, "Nhà D", { status: "APPROVED" })];
  open("/admin/unlock-requests?status=ALL&search=nhà&limit=100");
  const rejected = await row(/Nhà C/);
  expect(within(rejected).getByText(/Còn ảnh cũ/)).toBeInTheDocument();
  expect(within(rejected).queryByRole("button", { name: "Mở khóa" })).toBeNull();
  expect(within(rejected).queryByRole("button", { name: "Từ chối" })).toBeNull();
  expect(within(rejected).getByRole("button", { name: "Xem địa điểm" })).toBeEnabled();
  expect(listCalls()[0]).toEqual({ page: 1, limit: 50, status: undefined, search: "nhà" });
});

it("shows the images, the video and the rest before deciding", async () => {
  open();
  fireEvent.click(within(await row(/Nhà A/)).getByRole("button", { name: "Xem địa điểm" }));
  expect(await screen.findByText("Mô tả hiện tại")).toBeInTheDocument();
  expect(get).toHaveBeenCalledWith("/admin/locations/10");
  const drawer = screen.getByRole("dialog");
  expect(drawer.querySelector('img[src="https://img.test/1.jpg"]')).not.toBeNull();
  expect(drawer.querySelector('video[src="https://img.test/2.mp4"]')).toHaveAttribute("controls");
  expect(within(drawer).getByText("1 Phố Huế")).toBeInTheDocument();
  expect(within(drawer).getAllByText("Trần Chủ").length).toBeGreaterThan(0);
  expect(within(drawer).getByText("Sai ảnh bìa")).toBeInTheDocument();
  expect(within(drawer).getByText(/Wi-Fi/)).toBeInTheDocument();
  expect(within(drawer).getByRole("button", { name: "Mở khóa" })).toBeEnabled();
});

it("says so when the location could not be read", async () => {
  open();
  const button = within(await row(/Nhà A/)).getByRole("button", { name: "Xem địa điểm" });
  get.mockRejectedValue(new Error("mạng"));
  fireEvent.click(button);
  expect(await screen.findByText("Không đọc được địa điểm.")).toBeInTheDocument();
});

it("unlocks after a confirmation and reads the queue again", async () => {
  patch.mockResolvedValue({ data: {} });
  open();
  fireEvent.click(within(await row(/Nhà A/)).getByRole("button", { name: "Mở khóa" }));
  const dialog = await screen.findByRole("dialog");
  expect(patch).not.toHaveBeenCalled();
  rows = [rowOf(2, "Nhà B")];
  fireEvent.click(within(dialog).getByRole("button", { name: "Mở khóa" }));
  await waitFor(() => expect(screen.queryByRole("row", { name: /Nhà A/ })).toBeNull());
  expect(patch.mock.calls).toEqual([["/admin/locations/10/status", { isLocked: false }, undefined]]);
});

it("needs a reason to reject, and closes when someone else decided first", async () => {
  open();
  fireEvent.click(within(await row(/Nhà A/)).getByRole("button", { name: "Từ chối" }));
  const dialog = await screen.findByRole("dialog");
  const submit = within(dialog).getByRole("button", { name: "Từ chối yêu cầu" });
  fireEvent.click(submit);
  expect(await within(dialog).findByText("Vui lòng nhập lý do.")).toBeInTheDocument();
  expect(patch).not.toHaveBeenCalled();

  const reason = within(dialog).getByLabelText("Lý do từ chối");
  expect(reason).toHaveAttribute("maxlength", "500");
  fireEvent.change(reason, { target: { value: " Còn ảnh cũ " } });
  patch.mockRejectedValue(conflict);
  rows = [rowOf(2, "Nhà B")];
  fireEvent.click(submit);
  expect(await screen.findByText("Yêu cầu này đã được xử lý")).toBeInTheDocument();
  expect(patch).toHaveBeenCalledWith("/admin/location-unlock-requests/1/reject", { reason: "Còn ảnh cũ" });
  await waitFor(() => expect(screen.queryByLabelText("Lý do từ chối")).toBeNull());
});

it("offers no action while the queue is being read again", async () => {
  patch.mockResolvedValue({ data: {} });
  open();
  fireEvent.click(within(await row(/Nhà A/)).getByRole("button", { name: "Từ chối" }));
  fireEvent.change(await screen.findByLabelText("Lý do từ chối"), { target: { value: "Chưa" } });
  get.mockReturnValue(new Promise(() => undefined));
  fireEvent.click(screen.getByRole("button", { name: "Từ chối yêu cầu" }));
  await waitFor(() => expect(patch).toHaveBeenCalled());
  const other = await row(/Nhà B/);
  await waitFor(() => expect(within(other).getByRole("button", { name: "Mở khóa" })).toBeDisabled());
  expect(within(other).getByRole("button", { name: "Từ chối" })).toBeDisabled();
});

it("cannot reject twice while the answer to the first is unknown", async () => {
  patch.mockRejectedValue(new Error("Network Error"));
  open();
  fireEvent.click(within(await row(/Nhà A/)).getByRole("button", { name: "Từ chối" }));
  fireEvent.change(await screen.findByLabelText("Lý do từ chối"), { target: { value: "Chưa" } });
  get.mockReturnValue(new Promise(() => undefined));
  const submit = screen.getByRole("button", { name: /Từ chối yêu cầu/ });
  fireEvent.click(submit);
  await waitFor(() => expect(patch).toHaveBeenCalledTimes(1));
  await waitFor(() => expect(submit).not.toHaveClass("ant-btn-loading"));
  expect(submit).toBeDisabled();
  fireEvent.click(submit);
  expect(patch).toHaveBeenCalledTimes(1);
});

it("lets a refusal go on after the queue could not be read, keeping the reason", async () => {
  patch.mockRejectedValue(new Error("Network Error"));
  open();
  fireEvent.click(within(await row(/Nhà A/)).getByRole("button", { name: "Từ chối" }));
  const reason = await screen.findByLabelText("Lý do từ chối");
  fireEvent.change(reason, { target: { value: "Chưa" } });
  const read = get.getMockImplementation()!;
  get.mockRejectedValue(new Error("Network Error"));
  fireEvent.click(screen.getByRole("button", { name: "Từ chối yêu cầu" }));
  const retry = await within(screen.getByRole("dialog")).findByRole("button", { name: "Thử lại" });
  get.mockImplementation(read);
  fireEvent.click(retry);
  await waitFor(() => expect(screen.getByRole("button", { name: "Từ chối yêu cầu" })).toBeEnabled());
  expect(reason).toHaveValue("Chưa");
});

it("reads the location again each time it is opened", async () => {
  open();
  const view = within(await row(/Nhà A/)).getByRole("button", { name: "Xem địa điểm" });
  fireEvent.click(view);
  expect(await screen.findByText("Mô tả hiện tại")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Đóng" }));
  get.mockReturnValue(new Promise(() => undefined));
  await waitFor(() => expect(screen.queryByText("Mô tả hiện tại")).toBeNull());
  fireEvent.click(view);
  expect(await screen.findByLabelText("Đang đọc địa điểm")).toBeInTheDocument();
  expect(within(screen.getByRole("dialog")).queryByRole("button", { name: "Mở khóa" })).toBeNull();
});

it("goes back a page when the last one is empty", async () => {
  rows = [];
  totalPages = 1;
  open("/admin/unlock-requests?page=2");
  await waitFor(() => expect(listCalls().at(-1)).toMatchObject({ page: 1 }));
});

it("offers to read again after an error", async () => {
  const read = get.getMockImplementation()!;
  get.mockRejectedValue(new Error("mạng"));
  open();
  const retry = await screen.findByRole("button", { name: "Thử lại" });
  get.mockImplementation(read);
  fireEvent.click(retry);
  expect(await row(/Nhà A/)).toBeInTheDocument();
});
