import { onlineManager } from "@tanstack/react-query";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { axiosClient } from "@shared/services";
import { renderAdmin } from "../../../bookings/testUtils";
import { AdminUnlockRequestsPage } from ".";

const get = vi.spyOn(axiosClient, "get");
const patch = vi.spyOn(axiosClient, "patch");

const ACCOUNTS = "/admin/account-unlock-requests";
const LOCATIONS = "/admin/location-unlock-requests";

const rowOf = (id: number, user: object = {}, changes: object = {}) => ({
  id,
  message: `Lời nhắn ${id}`,
  status: "PENDING",
  rejectReason: null,
  createdAt: "2026-12-23T04:00:00.000Z",
  decidedAt: null,
  user: {
    id: id * 10,
    fullName: `Khách ${id}`,
    email: `u${id}@example.test`,
    phoneNumber: "0900000009",
    userRole: 2,
    status: 2,
    lockReason: "Spam",
    lockedAt: null,
    ...user,
  },
  ...changes,
});

let rows: object[];
let totalPages: number;
let pendingCount: number | undefined;
const callsTo = (path: string) =>
  get.mock.calls.filter(([url]) => url === path).map(([, config]) => config?.params);
const listCalls = () => callsTo(ACCOUNTS).filter(({ limit }) => limit !== 1);
const countCalls = () => callsTo(ACCOUNTS).filter(({ limit }) => limit === 1);
const open = (query = "?tab=accounts") =>
  renderAdmin(<AdminUnlockRequestsPage />, `/admin/unlock-requests${query}`);
const row = (name: RegExp) => screen.findByRole("row", { name });
const tab = (name: RegExp) => screen.getByRole("tab", { name });
const conflict = Object.assign(new Error(), {
  isAxiosError: true,
  response: { status: 409, data: { message: "Yêu cầu này đã được xử lý" } },
});

beforeEach(() => {
  vi.clearAllMocks();
  rows = [rowOf(1), rowOf(2)];
  totalPages = 1;
  pendingCount = 7;
  get.mockImplementation(async (url, config) => ({
    data: {
      data: url === ACCOUNTS ? rows : [],
      meta: { page: Number(config?.params?.page), limit: 10, total: rows.length, totalPages },
      pendingCount: url === ACCOUNTS ? pendingCount : 3,
    },
  }));
});

it("opens the accounts from the address, with both counts", async () => {
  open();
  const first = await row(/Khách 1/);
  for (const text of ["Khách hàng", "u1@example.test", "0900000009", "Spam", "Lời nhắn 1"])
    expect(within(first).getByText(new RegExp(text))).toBeInTheDocument();
  await waitFor(() => expect(tab(/Tài khoản/)).toHaveTextContent("7 đang chờ"));
  await waitFor(() => expect(tab(/Địa điểm/)).toHaveTextContent("3 đang chờ"));
  expect(tab(/Tài khoản/)).toHaveAttribute("aria-selected", "true");
  expect(listCalls()).toEqual([{ page: 1, limit: 10, status: "PENDING", search: undefined }]);
  expect(callsTo(LOCATIONS)).toEqual([{ page: 1, limit: 1 }]);
});

it("shows no count that the API did not give", async () => {
  pendingCount = undefined;
  open();
  await row(/Khách 1/);
  await waitFor(() => expect(tab(/Địa điểm/)).toHaveTextContent("3 đang chờ"));
  expect(tab(/Tài khoản/)).not.toHaveTextContent("đang chờ");
});

it("drops the search and the page of the other kind when switching", async () => {
  totalPages = 3;
  open("?tab=accounts&search=an&page=2&status=ALL");
  await row(/Khách 1/);
  expect(listCalls()[0]).toEqual({ page: 2, limit: 10, status: undefined, search: "an" });
  fireEvent.click(tab(/Địa điểm/));
  await waitFor(() =>
    expect(callsTo(LOCATIONS)).toContainEqual({
      page: 1,
      limit: 10,
      status: "PENDING",
      search: undefined,
    }),
  );
  expect(screen.queryByRole("row", { name: /Khách 1/ })).toBeNull();
  expect(listCalls()).toHaveLength(1);
});

it("shows someone without a name, and someone unlocked since", async () => {
  rows = [
    rowOf(3, { fullName: null, phoneNumber: null, userRole: 1, lockReason: null }),
    rowOf(4, { status: 0, lockReason: null }, { status: "APPROVED" }),
  ];
  open("?tab=accounts&status=ALL");
  const nameless = await row(/u3@example.test/);
  expect(within(nameless).getByText("Chủ cơ sở")).toBeInTheDocument();
  expect(within(nameless).getByText(/không có lý do được lưu/i)).toBeInTheDocument();
  const unlocked = await row(/Khách 4/);
  expect(within(unlocked).getByText("Hiện không bị khóa")).toBeInTheDocument();
  expect(within(unlocked).queryByRole("button")).toBeNull();
});

it("unlocks the person after a confirmation, then reads the list and the count again", async () => {
  patch.mockResolvedValue({ data: {} });
  open();
  fireEvent.click(within(await row(/Khách 1/)).getByRole("button", { name: "Mở khóa" }));
  const dialog = await screen.findByRole("dialog");
  expect(within(dialog).getByText(/Khách 1.*chấp nhận yêu cầu.*email/)).toBeInTheDocument();
  expect(patch).not.toHaveBeenCalled();
  await waitFor(() => expect(countCalls()).toHaveLength(1));
  rows = [rowOf(2)];
  fireEvent.click(within(dialog).getByRole("button", { name: "Mở khóa" }));
  await waitFor(() => expect(screen.queryByRole("row", { name: /Khách 1/ })).toBeNull());
  expect(patch.mock.calls).toEqual([["/admin/users/10/status", { status: 0 }]]);
  await waitFor(() => expect(countCalls()).toHaveLength(2));
});

it("needs a reason to reject, and closes when someone else decided first", async () => {
  open();
  fireEvent.click(within(await row(/Khách 1/)).getByRole("button", { name: "Từ chối" }));
  const reason = await screen.findByLabelText("Lý do từ chối");
  const submit = screen.getByRole("button", { name: "Từ chối yêu cầu" });
  expect(screen.getByText(/qua email.*Tài khoản vẫn bị khóa/)).toBeInTheDocument();
  expect(reason).toHaveAttribute("maxlength", "500");
  fireEvent.click(submit);
  expect(await screen.findByText("Vui lòng nhập lý do.")).toBeInTheDocument();
  expect(patch).not.toHaveBeenCalled();
  fireEvent.change(reason, { target: { value: " Chưa đủ " } });
  patch.mockRejectedValue(conflict);
  rows = [rowOf(2)];
  fireEvent.click(submit);
  expect(await screen.findByText("Yêu cầu này đã được xử lý")).toBeInTheDocument();
  expect(patch.mock.calls).toEqual([[`${ACCOUNTS}/1/reject`, { reason: "Chưa đủ" }]]);
  await waitFor(() => expect(screen.queryByLabelText("Lý do từ chối")).toBeNull());
});

it("offers no action on a list that is being read again", async () => {
  patch.mockResolvedValue({ data: {} });
  open();
  fireEvent.click(within(await row(/Khách 1/)).getByRole("button", { name: "Mở khóa" }));
  const dialog = await screen.findByRole("dialog");
  get.mockReturnValue(new Promise(() => undefined));
  fireEvent.click(within(dialog).getByRole("button", { name: "Mở khóa" }));
  await waitFor(() => expect(patch).toHaveBeenCalled());
  const other = await row(/Khách 2/);
  await waitFor(() =>
    expect(within(other).getByRole("button", { name: "Mở khóa" })).toBeDisabled(),
  );
  expect(within(other).getByRole("button", { name: "Từ chối" })).toBeDisabled();
});

it("does not unlock from a confirmation left open after someone else decided", async () => {
  open();
  fireEvent.click(within(await row(/Khách 1/)).getByRole("button", { name: "Mở khóa" }));
  const dialog = await screen.findByRole("dialog");
  rows = [rowOf(2)];
  act(() => onlineManager.setOnline(false));
  act(() => onlineManager.setOnline(true));
  await waitFor(() => expect(screen.queryByRole("row", { name: /Khách 1/ })).toBeNull());
  fireEvent.click(within(dialog).getByRole("button", { name: "Mở khóa" }));
  expect(await screen.findByText(/Danh sách vừa thay đổi/)).toBeInTheDocument();
  expect(patch).not.toHaveBeenCalled();
});

it("goes back a page when the last one is empty", async () => {
  rows = [];
  open("?tab=accounts&page=2");
  await waitFor(() => expect(listCalls().at(-1)).toMatchObject({ page: 1 }));
});
