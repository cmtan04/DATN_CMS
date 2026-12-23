import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { App } from "antd";
import { useState } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { refundsApi, type RefundRow, type RefundStatus } from "../../api";
import { RefundModal } from ".";

const ME = 1;

const refund = (over: Partial<RefundRow> = {}): RefundRow => ({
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
  status: "PENDING",
  adminNote: null,
  manualBy: null,
  transferReference: null,
  transferError: null,
  cancelledAt: "2026-12-20T03:00:00.000Z",
  checkInAt: "2026-12-25T07:00:00.000Z",
  processedAt: null,
  createdAt: "2026-12-20T03:00:00.000Z",
  updatedAt: "2026-12-20T03:00:00.000Z",
  ...over,
});

const apiError = (message: string) =>
  Object.assign(new Error("409"), { response: { data: { message } } });

const onClose = vi.fn();

function Harness({ initial, stale }: { initial: RefundRow; stale?: boolean }) {
  const [current, setCurrent] = useState(initial);
  return (
    <RefundModal
      refund={current}
      adminId={ME}
      stale={stale}
      onChange={setCurrent}
      onClose={onClose}
      onError={() => undefined}
    />
  );
}

const open = (over: Partial<RefundRow> = {}, stale = false) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <App>
        <Harness initial={refund(over)} stale={stale} />
      </App>
    </QueryClientProvider>,
  );

const button = (name: string | RegExp) => screen.getByRole("button", { name });
const actionNames = () =>
  screen
    .getAllByRole("button")
    .map((element) => element.textContent)
    .filter((name) => name && name !== "Đóng");

beforeEach(() => {
  vi.restoreAllMocks();
  onClose.mockReset();
});

describe("RefundModal", () => {
  it.each<[RefundStatus, string[]]>([
    ["PENDING", ["Từ chối", "Yêu cầu cập nhật tài khoản", "Nhận chuyển tay"]],
    ["FAILED", ["Từ chối", "Yêu cầu cập nhật tài khoản", "Nhận chuyển tay"]],
    ["NEEDS_BANK_INFO", ["Từ chối", "Rút yêu cầu cập nhật"]],
    ["MANUAL", ["Trả lại", "Ghi nhận đã chuyển"]],
    ["PROCESSING", []],
    ["COMPLETED", []],
    ["REJECTED", []],
    ["CANCELLED", []],
  ])("offers the actions allowed for %s", (status, expected) => {
    open({ status, manualBy: ME });
    expect(actionNames()).toEqual(expected);
  });

  it("offers no transfer while the guest has no account", () => {
    open({ status: "NEEDS_BANK_INFO", accountNumber: "", bankName: "" });
    expect(actionNames()).toEqual(["Từ chối"]);
  });

  it("shows the account returned by the claim, not the one loaded earlier", async () => {
    vi.spyOn(refundsApi, "claim").mockResolvedValue({
      ...refund({ status: "MANUAL", manualBy: ME }),
      accountNumber: "9988776655",
      bankName: "ACB",
      updatedAt: "2026-12-21T03:00:00.000Z",
    });
    open();
    expect(screen.queryByLabelText("Mã giao dịch ngân hàng")).toBeNull();

    fireEvent.click(button("Nhận chuyển tay"));

    expect(await screen.findByLabelText("Mã giao dịch ngân hàng")).toBeInTheDocument();
    expect(screen.getByText("9988776655")).toBeInTheDocument();
    expect(screen.queryByText("0011223344")).toBeNull();
    expect(screen.getByText("Lê Khách")).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("records a transfer only with a reference and a confirmation", async () => {
    const complete = vi
      .spyOn(refundsApi, "complete")
      .mockResolvedValue({} as never);
    open({ status: "MANUAL", manualBy: ME });

    fireEvent.click(button("Ghi nhận đã chuyển"));
    expect(await screen.findByText("Vui lòng nhập mã giao dịch.")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Mã giao dịch ngân hàng"), {
      target: { value: "  FT123  " },
    });
    fireEvent.click(button("Ghi nhận đã chuyển"));

    const confirm = (await screen.findAllByText("Xác nhận đã chuyển tiền?"))[0].closest<HTMLElement>(
      '[role="dialog"]',
    )!;
    expect(confirm).toHaveTextContent("500.000");
    expect(confirm).toHaveTextContent("0011223344");
    expect(confirm).toHaveTextContent("FT123");
    expect(complete).not.toHaveBeenCalled();

    fireEvent.click(within(confirm).getByRole("button", { name: "Đã chuyển đủ" }));
    await waitFor(() => expect(complete).toHaveBeenCalledWith(9, "FT123", undefined));
    await waitFor(() => expect(onClose).toHaveBeenCalled());
  });

  it("keeps what was typed and shows the reason when recording is refused", async () => {
    vi.spyOn(refundsApi, "complete").mockRejectedValue(
      apiError("Mã giao dịch đã được dùng"),
    );
    open({ status: "MANUAL", manualBy: ME });
    fireEvent.change(screen.getByLabelText("Mã giao dịch ngân hàng"), {
      target: { value: "FT1" },
    });
    fireEvent.click(button("Ghi nhận đã chuyển"));
    fireEvent.click(await screen.findByRole("button", { name: "Đã chuyển đủ" }));

    expect(await screen.findByText("Mã giao dịch đã được dùng")).toBeInTheDocument();
    expect(screen.getByLabelText("Mã giao dịch ngân hàng")).toHaveValue("FT1");
    expect(onClose).not.toHaveBeenCalled();
  });

  it("releases only after confirming that nothing was sent", async () => {
    const release = vi
      .spyOn(refundsApi, "release")
      .mockResolvedValue({} as never);
    open({ status: "MANUAL", manualBy: ME });

    fireEvent.click(button("Trả lại"));
    fireEvent.click(button("Xác nhận trả lại"));
    expect(await screen.findByText("Cần xác nhận trước khi trả lại.")).toBeInTheDocument();
    expect(release).not.toHaveBeenCalled();

    fireEvent.click(screen.getByLabelText("Tôi chắc chắn chưa chuyển tiền"));
    fireEvent.click(button("Xác nhận trả lại"));
    await waitFor(() => expect(release).toHaveBeenCalledWith(9));
  });

  it("warns when another admin holds the refund and asks to check the statement", () => {
    open({ status: "MANUAL", manualBy: 77 });
    expect(screen.getByText(/Quản trị viên khác đang giữ/)).toBeInTheDocument();

    fireEvent.click(button("Trả lại"));
    expect(
      screen.getByLabelText(/Đã đối chiếu sao kê hoặc hỏi người đang giữ/),
    ).toBeInTheDocument();
  });

  it("requires a reason to reject or to ask the guest for another account", async () => {
    const reject = vi.spyOn(refundsApi, "reject").mockResolvedValue({} as never);
    open();

    fireEvent.click(button("Từ chối"));
    fireEvent.click(button("Xác nhận từ chối"));
    expect(await screen.findByText("Vui lòng nhập lý do.")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Lý do từ chối"), {
      target: { value: " Trùng " },
    });
    fireEvent.click(button("Xác nhận từ chối"));
    await waitFor(() => expect(reject).toHaveBeenCalledWith(9, "Trùng"));
  });

  it("locks the actions when the data on screen is out of date", () => {
    open({}, true);
    expect(screen.getByText(/Yêu cầu đã thay đổi/)).toBeInTheDocument();
    expect(button("Nhận chuyển tay")).toBeDisabled();
    expect(button("Từ chối")).toBeDisabled();
  });

  it("shows why a transfer failed, and why a refund was rejected", () => {
    const { unmount } = open({ status: "FAILED", transferError: "Sai số tài khoản" });
    expect(screen.getByText(/Sai số tài khoản/)).toBeInTheDocument();
    unmount();

    open({ status: "REJECTED", adminNote: "Không đủ điều kiện" });
    expect(screen.getByText("Lý do từ chối")).toBeInTheDocument();
    expect(screen.getByText("Không đủ điều kiện")).toBeInTheDocument();
  });
});
