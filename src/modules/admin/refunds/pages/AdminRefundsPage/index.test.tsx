import { onlineManager, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { App } from "antd";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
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

/** Opens the refund this admin holds, then loses the answer to "Trả lại". */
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
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <App>
        <MemoryRouter initialEntries={["/admin/refunds?status=MANUAL"]}>
          <AdminRefundsPage />
        </MemoryRouter>
      </App>
    </QueryClientProvider>,
  );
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
});

describe("AdminRefundsPage", () => {
  it.each([
    ["left the filtered list", () => Promise.resolve(pageOf([]))],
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

  it("does not invite a payment while the browser is offline", async () => {
    await loseReleaseAnswer(() => Promise.resolve(pageOf([held])), true);
    expect(await screen.findByText(/Nếu chưa chuyển tiền, đừng chuyển/)).toBeInTheDocument();
    expect(copyButtons()).toHaveLength(0);

    // Reopened from the old list, as the keyboard still can.
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    fireEvent.click(screen.getByRole("button", { name: /Xem/, hidden: true }));
    expect(await screen.findByText(/Nếu chưa chuyển tiền, đừng chuyển/)).toBeInTheDocument();
    expect(copyButtons()).toHaveLength(0);
  });

  it("can be paid again once the list confirms it is still held", async () => {
    await loseReleaseAnswer(() => Promise.resolve(pageOf([held])));
    await waitFor(() => expect(copyButtons()).toHaveLength(2));
    expect(screen.queryByText(/đừng chuyển/)).toBeNull();
  });
});
