import { onlineManager, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { App } from "antd";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { stubChannel } from "../../../transfers/testUtils";
import { transfersApi } from "../../../transfers/api";
import { refundsApi, type RefundRow } from "../../api";
import { AdminRefundsPage } from ".";

vi.mock("@modules/auth", () => ({ useAuth: () => ({ user: { id: 1 } }) }));

const held: RefundRow = {
  id: 9,
  bookingCode: "SHB-09",
  locationName: "Nhà A",
  userId: 5,
  userFullName: "Lê Khách",
  userEmail: null,
  totalAmount: 1_000_000,
  refundAmount: 500_000,
  cancellationFee: 500_000,
  refundPercentage: 50,
  bankName: "Vietcombank",
  bankBin: "970436",
  fingerprint: "fp-1",
  accountNumber: "0011223344",
  accountHolder: "LE KHACH",
  reason: "Đổi lịch",
  status: "MANUAL",
  adminNote: null,
  manualBy: 1,
  transferReference: null,
  transferError: null,
  cancelledAt: "2026-12-20T03:00:00.000Z",
  checkInAt: "2026-12-25T07:00:00.000Z",
  processedAt: null,
  createdAt: "2026-12-20T03:00:00.000Z",
  updatedAt: "2026-12-20T03:00:00.000Z",
};
const pageOf = (rows: RefundRow[]) => ({
  data: rows,
  meta: { page: 1, limit: 10, total: rows.length, totalPages: 1 },
});
const copyButtons = () => document.querySelectorAll(".ant-modal .ant-typography-copy");

const newClient = () =>
  new QueryClient({ defaultOptions: { queries: { retry: false } } });
const renderPage = (client = newClient()) =>
  render(
    <QueryClientProvider client={client}>
      <App>
        <MemoryRouter initialEntries={["/admin/refunds?status=MANUAL"]}>
          <AdminRefundsPage />
        </MemoryRouter>
      </App>
    </QueryClientProvider>,
  );

/** Opens the refund this admin holds, then loses the answer to "Trả lại". */
const later = <T,>(value: T) =>
  new Promise<T>((resolve) => setTimeout(() => resolve(value), 5));

async function loseReleaseAnswer(
  reload: () => Promise<ReturnType<typeof pageOf>>,
  offline = false,
) {
  const list = vi.spyOn(refundsApi, "list").mockResolvedValueOnce(pageOf([held]));
  list.mockImplementation(reload);
  vi.spyOn(refundsApi, "release").mockImplementation(async () => {
    if (offline) onlineManager.setOnline(false);
    throw new Error("timeout");
  });
  renderPage();
  fireEvent.click(await screen.findByRole("button", { name: /Xem/ }));
  expect(copyButtons()).toHaveLength(2);
  fireEvent.change(screen.getByLabelText("Mã giao dịch ngân hàng"), {
    target: { value: "FT-1" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Trả lại" }));
  fireEvent.click(screen.getByRole("checkbox"));
  fireEvent.click(screen.getByRole("button", { name: "Xác nhận trả lại" }));
  if (!offline) await waitFor(() => expect(list).toHaveBeenCalledTimes(2));
}

beforeEach(() => {
  vi.restoreAllMocks();
  onlineManager.setOnline(true);
  stubChannel();
});

describe("AdminRefundsPage", () => {
  it.each([
    ["left the filtered list", () => later(pageOf([]))],
    ["could not be read again", () => Promise.reject(new Error("offline"))],
  ])("does not invite a payment when the refund %s", async (_, reload) => {
    await loseReleaseAnswer(reload);

    expect(await screen.findByText(/Nếu chưa chuyển tiền, đừng chuyển/)).toBeInTheDocument();
    expect(copyButtons()).toHaveLength(0);

    // A transfer already sent must still be recordable, with what was typed.
    fireEvent.click(await screen.findByRole("button", { name: "Quay lại" }));
    const reference = screen.getByLabelText("Mã giao dịch ngân hàng");
    expect(reference).toHaveValue("FT-1");
    expect(reference).toBeEnabled();
    expect(screen.getByRole("button", { name: "Ghi nhận đã chuyển" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Trả lại" })).toBeDisabled();
  });

  it("does not invite a payment from a list kept since an earlier visit", async () => {
    const list = vi.spyOn(refundsApi, "list").mockResolvedValue(pageOf([held]));
    const client = newClient();
    const first = renderPage(client);
    await screen.findByRole("button", { name: /Xem/ });
    first.unmount();
    // The refund has left the list since.
    let finish = () => {};
    list.mockImplementation(
      () => new Promise((resolve) => (finish = () => resolve(pageOf([])))),
    );
    renderPage(client);
    fireEvent.click(await screen.findByRole("button", { name: /Xem/ }));
    expect(await screen.findByText(/Nếu chưa chuyển tiền, đừng chuyển/)).toBeInTheDocument();
    expect(copyButtons()).toHaveLength(0);
    finish();
    await screen.findByText("Không có dữ liệu phù hợp.");
    expect(copyButtons()).toHaveLength(0);
    expect(screen.getByText(/Nếu chưa chuyển tiền, đừng chuyển/)).toBeInTheDocument();
  });

  it("does not invite a payment while the browser is offline", async () => {
    await loseReleaseAnswer(() => later(pageOf([held])), true);
    expect(await screen.findByText(/Nếu chưa chuyển tiền, đừng chuyển/)).toBeInTheDocument();
    expect(copyButtons()).toHaveLength(0);

    // Reopened from the old list, as the keyboard still can.
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    fireEvent.click(screen.getByRole("button", { name: /Xem/, hidden: true }));
    expect(await screen.findByText(/Nếu chưa chuyển tiền, đừng chuyển/)).toBeInTheDocument();
    expect(copyButtons()).toHaveLength(0);
  });

  it("shows the result of an automatic transfer without a reload", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      const list = vi
        .spyOn(refundsApi, "list")
        .mockResolvedValueOnce(pageOf([{ ...held, status: "PROCESSING" }]))
        .mockResolvedValue(pageOf([{ ...held, status: "COMPLETED" }]));
      renderPage();
      expect(await screen.findByText("Đang chuyển tự động")).toBeInTheDocument();
      await act(() => vi.advanceTimersByTimeAsync(10_000));
      expect(await screen.findByText("Đã hoàn tiền")).toBeInTheDocument();
      // Nothing is on its way any more, so nothing is read again.
      await act(() => vi.advanceTimersByTimeAsync(30_000));
      expect(list).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it("locks a refund after a lost batch approval until it is read again", async () => {
    const waiting: RefundRow = { ...held, status: "PENDING", manualBy: null };
    const list = vi.spyOn(refundsApi, "list").mockResolvedValueOnce(pageOf([waiting]));
    list.mockRejectedValue(new Error("offline"));
    vi.spyOn(transfersApi, "preview").mockResolvedValue({
      ids: [9], fingerprint: "all", count: 1, totalAmount: 500_000, balance: 5_000_000,
      configured: true, remaining: 0, skipped: [],
      items: [{ id: 9, amount: 500_000, bankName: "VCB", accountNumberMasked: "****3344", accountHolder: "LE KHACH" }],
    });
    vi.spyOn(transfersApi, "approveAll").mockRejectedValue(new Error("timeout"));
    renderPage();
    await screen.findByText("SHB-09");
    fireEvent.click(screen.getByRole("button", { name: "Duyệt tất cả" }));
    fireEvent.click(await screen.findByRole("button", { name: /Duyệt 1 khoản/ }));
    expect(await screen.findByText(/Lần duyệt trước chưa rõ kết quả/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Đóng" }));

    fireEvent.click(screen.getByRole("button", { name: /Xem/, hidden: true }));
    expect(await screen.findByText(/Thao tác trước chưa rõ kết quả/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Nhận chuyển tay" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Duyệt chuyển tự động" })).toBeDisabled();
  });

  it("can be paid again once the list confirms it is still held", async () => {
    await loseReleaseAnswer(() => later(pageOf([held])));
    await waitFor(() => expect(copyButtons()).toHaveLength(2));
    expect(screen.queryByText(/Nếu chưa chuyển tiền/)).toBeNull();
  });
});
