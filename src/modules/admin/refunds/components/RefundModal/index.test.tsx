import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { App } from "antd";
import { useState } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useUnconfirmed } from "@shared/hooks";
import { transfersApi } from "../../../transfers/api";
import { refusal, stubChannel, transferOf } from "../../../transfers/testUtils";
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
  bankBin: "970436",
  fingerprint: "fp-1",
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

const onClose = vi.fn();

function Harness({ initial, stale }: { initial: RefundRow; stale?: boolean }) {
  const [current, setCurrent] = useState(initial);
  const unconfirmed = useUnconfirmed();
  return (
    <RefundModal
      refund={current}
      adminId={ME}
      stale={stale}
      onChange={setCurrent}
      onClose={onClose}
      unconfirmed={unconfirmed}
    />
  );
}

const open = (over: Partial<RefundRow> = {}, stale = false) =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <App>
        <Harness initial={refund(over)} stale={stale} />
      </App>
    </QueryClientProvider>,
  );

const button = (name: string | RegExp) => screen.getByRole("button", { name });
const enabled = (name: string) =>
  waitFor(() => expect(button(name)).toBeEnabled());
const actionNames = () =>
  screen
    .getAllByRole("button")
    .map((element) => element.textContent)
    .filter((name) => name && name !== "Đóng");

beforeEach(() => {
  vi.restoreAllMocks();
  onClose.mockReset();
  stubChannel();
});

describe("RefundModal", () => {
  it.each<[RefundStatus, string[]]>([
    ["PENDING", ["Từ chối", "Yêu cầu cập nhật tài khoản", "Nhận chuyển tay", "Duyệt chuyển tự động"]],
    ["FAILED", ["Từ chối", "Yêu cầu cập nhật tài khoản", "Nhận chuyển tay", "Duyệt chuyển tự động"]],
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

  it("offers only a manual transfer while the guest has no account", () => {
    open({ status: "NEEDS_BANK_INFO", accountNumber: "", bankName: "" });
    expect(actionNames()).toEqual(["Nhận chuyển tay"]);
    expect(screen.getByText(/liên hệ khách để lấy tài khoản/)).toBeInTheDocument();
  });

  it("records where the money went when the guest gave no account", async () => {
    const complete = vi.spyOn(refundsApi, "complete").mockResolvedValue({} as never);
    open({ status: "MANUAL", manualBy: ME, accountNumber: "", bankName: "", accountHolder: "" });
    const fill = (label: string, value: string) =>
      fireEvent.change(screen.getByLabelText(label), { target: { value } });
    fill("Mã giao dịch ngân hàng", "FT9");
    fireEvent.click(button("Ghi nhận đã chuyển"));
    expect(await screen.findAllByText(/^(Vui lòng ghi tên|Chỉ ghi đúng 4 số cuối)/)).toHaveLength(3);

    // The guest gets this by email: a full account number must not go there.
    fill("Ngân hàng đã chuyển tới", "ACB 9988 - 7766 - 5544");
    fill("4 số cuối tài khoản", "665");
    fill("Chủ tài khoản", "LE KHACH");
    fireEvent.click(button("Ghi nhận đã chuyển"));
    await waitFor(() =>
      expect(screen.queryByText(/Vui lòng ghi tên chủ tài khoản/)).toBeNull(),
    );
    expect(screen.getByText(/Vui lòng ghi tên ngân hàng/)).toBeInTheDocument();
    expect(screen.getByText("Chỉ ghi đúng 4 số cuối.")).toBeInTheDocument();
    expect(screen.queryByText("Xác nhận đã chuyển tiền?")).toBeNull();

    fill("Ngân hàng đã chuyển tới", " ACB ");
    fill("4 số cuối tài khoản", "6655");
    fireEvent.click(button("Ghi nhận đã chuyển"));
    const confirm = (await screen.findAllByText("Xác nhận đã chuyển tiền?"))[0].closest<HTMLElement>(
      '[role="dialog"]',
    )!;
    expect(confirm).toHaveTextContent("ACB, ****6655, LE KHACH");
    fireEvent.click(within(confirm).getByRole("button", { name: "Đã chuyển đủ" }));
    await waitFor(() =>
      expect(complete).toHaveBeenCalledWith(9, "FT9", "ACB, ****6655, LE KHACH"),
    );
  });

  it("does not repeat the cancellation reason as a note", () => {
    open({ status: "NEEDS_BANK_INFO", accountNumber: "", reason: "Mất điện", adminNote: "Mất điện" });
    expect(screen.getAllByText("Mất điện")).toHaveLength(1);
    expect(screen.queryByText("Lý do yêu cầu cập nhật")).toBeNull();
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

    await enabled("Nhận chuyển tay");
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
      refusal("Mã giao dịch đã được dùng"),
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

  describe("automatic transfer", () => {
    const approveSpy = () =>
      vi.spyOn(transfersApi, "approve").mockResolvedValue({} as never);
    const openConfirm = async () => {
      await enabled("Duyệt chuyển tự động");
      fireEvent.click(button("Duyệt chuyển tự động"));
      return (await screen.findAllByText("Duyệt chuyển tự động?"))[0].closest<HTMLElement>(
        '[role="dialog"]',
      )!;
    };

    it("sends only after a confirmation naming the amount and the account", async () => {
      const approve = approveSpy();
      open();
      const confirm = await openConfirm();
      for (const text of ["500.000", "Vietcombank", "0011223344", "LE KHACH", "không thu hồi được"])
        expect(confirm).toHaveTextContent(text);
      expect(approve).not.toHaveBeenCalled();

      const send = within(confirm).getByRole("button", { name: "Duyệt và chuyển tiền" });
      fireEvent.click(send);
      fireEvent.click(send);
      await waitFor(() => expect(onClose).toHaveBeenCalled());
      expect(approve.mock.calls).toEqual([["refunds", 9, { fingerprint: "fp-1" }]]);
    });

    it("asks for the bank only when it is not known", async () => {
      const approve = approveSpy();
      const { unmount } = open();
      expect(screen.queryByLabelText("Ngân hàng nhận tiền")).toBeNull();
      unmount();

      open({ bankBin: null, bankName: "ngân hàng á châu" });
      await enabled("Nhận chuyển tay");
      expect(button("Duyệt chuyển tự động")).toBeDisabled();
      fireEvent.mouseDown(screen.getByLabelText("Ngân hàng nhận tiền"));
      fireEvent.click(await screen.findByTitle("ACB"));
      const confirm = await openConfirm();
      expect(confirm).toHaveTextContent("ACB");
      fireEvent.click(within(confirm).getByRole("button", { name: "Duyệt và chuyển tiền" }));
      await waitFor(() =>
        expect(approve).toHaveBeenCalledWith("refunds", 9, {
          fingerprint: "fp-1",
          bankBin: "970416",
        }),
      );
    });

    it("explains what to do when the chosen bank cannot receive transfers", async () => {
      vi.spyOn(transfersApi, "approve").mockRejectedValue(
        refusal("Ngân hàng này không nhận chuyển khoản", 400),
      );
      open({ bankBin: null });
      await enabled("Nhận chuyển tay");
      fireEvent.mouseDown(screen.getByLabelText("Ngân hàng nhận tiền"));
      fireEvent.click(await screen.findByTitle("ACB"));
      fireEvent.click(
        within(await openConfirm()).getByRole("button", { name: "Duyệt và chuyển tiền" }),
      );
      expect(await screen.findByText(/hãy nhận chuyển tay hoặc yêu cầu khách/)).toBeInTheDocument();
      expect(await screen.findByText("Ngân hàng này không nhận chuyển khoản")).toBeInTheDocument();
    });

    it("leaves only the manual way while the channel is not configured", async () => {
      stubChannel({ channel: { configured: false, balance: null } });
      open();
      expect(await screen.findByText(/Kênh chi tự động chưa được cấu hình/)).toBeInTheDocument();
      expect(button("Duyệt chuyển tự động")).toBeDisabled();
      expect(button("Nhận chuyển tay")).toBeEnabled();
    });

    it("does not call a lost answer a failure", async () => {
      const approve = vi
        .spyOn(transfersApi, "approve")
        .mockRejectedValue(new Error("timeout"));
      open();
      fireEvent.click(
        within(await openConfirm()).getByRole("button", { name: "Duyệt và chuyển tiền" }),
      );
      expect(await screen.findByText(/^Chưa rõ kết quả/)).toBeInTheDocument();
      expect(await screen.findByText(/Thao tác trước chưa rõ kết quả/)).toBeInTheDocument();
      expect(onClose).not.toHaveBeenCalled();
      expect(approve).toHaveBeenCalledTimes(1);
    });

    it("asks to look a failed attempt up on payOS before paying by hand", async () => {
      stubChannel({ transfers: [transferOf()] });
      const claim = vi
        .spyOn(refundsApi, "claim")
        .mockResolvedValue(refund({ status: "MANUAL", manualBy: ME }));
      open({ status: "FAILED" });
      await enabled("Nhận chuyển tay");
      fireEvent.click(button("Nhận chuyển tay"));
      fireEvent.click(await screen.findByRole("button", { name: "Xác nhận nhận chuyển tay" }));
      expect(await screen.findByText("Cần kiểm tra trên payOS trước.")).toBeInTheDocument();
      expect(claim).not.toHaveBeenCalled();

      fireEvent.click(screen.getByLabelText(/Đã tra RF-9-1-ab12 trên payOS/));
      fireEvent.click(button("Xác nhận nhận chuyển tay"));
      expect(await screen.findByLabelText("Mã giao dịch ngân hàng")).toBeInTheDocument();
      expect(screen.queryByLabelText(/Đã tra/)).toBeNull();
    });

    it("cannot be paid by hand while earlier attempts are unknown", async () => {
      stubChannel().mockRejectedValue(refusal("Lỗi đọc", 500));
      open();
      expect(await screen.findByText("Lỗi đọc")).toBeInTheDocument();
      expect(button("Nhận chuyển tay")).toBeDisabled();
    });

    it("says when a transfer has ended but the refund left the list", async () => {
      stubChannel({ transfers: [transferOf({ status: "SUCCEEDED" })] });
      open({ status: "PROCESSING" });
      expect(await screen.findByText(/Lệnh chuyển đã có kết quả/)).toBeInTheDocument();
    });
  });
});
