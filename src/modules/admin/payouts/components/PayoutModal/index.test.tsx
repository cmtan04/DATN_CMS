import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { App } from "antd";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useUnconfirmed } from "@shared/hooks";
import { transfersApi } from "../../../transfers/api";
import { refusal, stubChannel, transferOf } from "../../../transfers/testUtils";
import { payoutKey, payoutsApi, type AdminPayoutDetail } from "../../api";
import { PayoutModal } from ".";

const ME = 1;
const payoutOf = (over: Partial<AdminPayoutDetail> = {}): AdminPayoutDetail => ({
  id: 9,
  bookingCode: "SHB-09",
  ownerId: 5,
  ownerName: "Trần Chủ",
  ownerEmail: null,
  source: "CANCELLATION",
  ownerReportedNoShowCount: 3,
  ownerFinishedCount: 40,
  amount: 500_000,
  status: "PENDING",
  hasBankAccount: true,
  bankAccountChangedAt: null,
  bankName: "Vietcombank",
  accountNumberMasked: "****3344",
  accountHolder: "TRAN CHU",
  automatic: false,
  fingerprint: "fp-1",
  transferError: null,
  claimVersion: 0,
  claimedBy: null,
  claimedAt: null,
  bankAccountChangedSinceClaim: false,
  transferReference: null,
  paidAt: null,
  createdAt: "2026-12-20T03:00:00.000Z",
  bank: null,
  history: [],
  ...over,
});
const bank = {
  bankBin: "970436",
  bankName: "Vietcombank",
  accountNumber: "0011223344",
  accountHolder: "TRAN CHU",
};
const held = (over: Partial<AdminPayoutDetail> = {}) =>
  payoutOf({ status: "PROCESSING", claimedBy: ME, claimVersion: 2, bank, ...over });
const later = <T,>(value: T) =>
  new Promise<T>((resolve) => setTimeout(() => resolve(value), 5));

const onClose = vi.fn();
let client: QueryClient;

function Harness() {
  return <PayoutModal id={9} adminId={ME} unconfirmed={useUnconfirmed()} onClose={onClose} />;
}
const show = () =>
  render(
    <QueryClientProvider client={client}>
      <App>
        <Harness />
      </App>
    </QueryClientProvider>,
  );
const open = async (payout: AdminPayoutDetail) => {
  const detail = vi.spyOn(payoutsApi, "detail").mockImplementation(() => later(payout));
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  show();
  await screen.findByText("SHB-09");
  return detail;
};
const button = (name: string) => screen.getByRole("button", { name });
const click = async (name: string) => {
  await waitFor(() => expect(button(name)).toBeEnabled());
  fireEvent.click(button(name));
};
const actionNames = () =>
  screen
    .getAllByRole("button")
    .map(({ textContent }) => textContent)
    .filter((name) => name && name !== "Đóng");
const copyButtons = () => document.querySelectorAll(".ant-typography-copy");
const record = async (reference: string) => {
  fireEvent.change(screen.getByLabelText("Mã giao dịch ngân hàng"), {
    target: { value: reference },
  });
  await click("Ghi nhận đã chuyển");
  fireEvent.click(await screen.findByRole("button", { name: "Đã chuyển đủ" }));
};

beforeEach(() => {
  vi.restoreAllMocks();
  onClose.mockReset();
  stubChannel();
});

describe("PayoutModal", () => {
  it.each<[string, AdminPayoutDetail, string[]]>([
    ["waiting", payoutOf(), ["Nhận chuyển tay", "Duyệt chuyển tự động"]],
    ["failed", payoutOf({ status: "FAILED" }), ["Nhận chuyển tay", "Duyệt chuyển tự động"]],
    ["without an account", payoutOf({ hasBankAccount: false, fingerprint: null, accountNumberMasked: null }), []],
    ["held by me", held(), ["Trả lại", "Ghi nhận đã chuyển"]],
    ["held by another admin", held({ claimedBy: 2, bank: null }), []],
    ["sent automatically", held({ automatic: true }), []],
    ["paid", payoutOf({ status: "PAID", bank }), []],
  ])("offers the actions allowed when %s", async (_, payout, expected) => {
    await open(payout);
    expect(actionNames()).toEqual(expected);
  });

  it("approves what the confirmation showed", async () => {
    const approve = vi.spyOn(transfersApi, "approve").mockResolvedValue({} as never);
    await open(payoutOf());
    await click("Duyệt chuyển tự động");
    const dialog = (await screen.findAllByText("Duyệt chuyển tự động?"))[0].closest<HTMLElement>(
      '[role="dialog"]',
    )!;
    for (const text of ["500.000", "Vietcombank", "****3344", "TRAN CHU"])
      expect(dialog).toHaveTextContent(text);
    fireEvent.click(within(dialog).getByRole("button", { name: "Duyệt và chuyển tiền" }));
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(approve).toHaveBeenCalledWith("payouts", 9, { fingerprint: "fp-1" });
  });

  it("shows the full account only once the payout is held", async () => {
    const detail = await open(payoutOf());
    expect(screen.queryByText("0011223344")).toBeNull();
    expect(copyButtons()).toHaveLength(0);
    vi.spyOn(payoutsApi, "claim").mockResolvedValue(held());
    detail.mockImplementation(() => later(held()));
    await click("Nhận chuyển tay");
    expect(await screen.findByText("0011223344")).toBeInTheDocument();
    expect(copyButtons()).toHaveLength(2);
  });

  it("does not let an older read undo a claim", async () => {
    const detail = await open(payoutOf());
    detail.mockImplementationOnce(
      () => new Promise((resolve) => setTimeout(() => resolve(payoutOf()), 60)),
    );
    detail.mockImplementation(() => new Promise(() => undefined));
    void client.refetchQueries({ queryKey: payoutKey(9) });
    vi.spyOn(payoutsApi, "claim").mockResolvedValue(held());
    await click("Nhận chuyển tay");
    await screen.findByText("0011223344");
    await new Promise((resolve) => setTimeout(resolve, 90));
    expect(screen.getByText("0011223344")).toBeInTheDocument();
  });

  it("records the reference under the claim that was shown", async () => {
    const confirm = vi.spyOn(payoutsApi, "confirm").mockResolvedValue({} as never);
    await open(held());
    await record(" FT1 ");
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(confirm).toHaveBeenCalledWith(9, { claimVersion: 2, transferReference: "FT1" });
  });

  it("can still record a payment when the state cannot be read again", async () => {
    const confirm = vi.spyOn(payoutsApi, "confirm").mockRejectedValue(new Error("timeout"));
    const detail = await open(held());
    detail.mockRejectedValue(new Error("offline"));
    await record("FT1");
    expect(await screen.findByText(/Nếu chưa chuyển tiền, đừng chuyển/)).toBeInTheDocument();
    expect(copyButtons()).toHaveLength(0);
    expect(button("Trả lại")).toBeDisabled();
    expect(screen.getByLabelText("Mã giao dịch ngân hàng")).toHaveValue("FT1");
    await click("Ghi nhận đã chuyển");
    await waitFor(() => expect(screen.getAllByRole("button", { name: "Đã chuyển đủ" }).length).toBeGreaterThan(0));
    expect(confirm).toHaveBeenCalledTimes(1);
  });

  it("keeps a reference refused as already used", async () => {
    vi.spyOn(payoutsApi, "confirm").mockRejectedValue(refusal("Mã giao dịch này đã được dùng"));
    await open(held());
    await record("FT1");
    expect(await screen.findByText(/Mã giao dịch này đã được dùng/)).toBeInTheDocument();
    expect(screen.getByLabelText("Mã giao dịch ngân hàng")).toHaveValue("FT1");
    expect(onClose).not.toHaveBeenCalled();
  });

  it("releases only with a reason and a confirmation that nothing was sent", async () => {
    const release = vi.spyOn(payoutsApi, "release").mockResolvedValue({} as never);
    await open(held());
    await click("Trả lại");
    await click("Xác nhận trả lại");
    expect(await screen.findByText("Vui lòng nhập lý do.")).toBeInTheDocument();
    expect(screen.getByText("Cần xác nhận trước khi trả lại.")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Lý do trả lại"), { target: { value: " Nhầm " } });
    fireEvent.click(screen.getByLabelText("Tôi chắc chắn chưa chuyển tiền"));
    await click("Xác nhận trả lại");
    await waitFor(() => expect(release).toHaveBeenCalledWith(9, { claimVersion: 2, reason: "Nhầm" }));
  });

  it("warns that the previous holder may have paid", async () => {
    await open(held({ claimedBy: 77 }));
    expect(screen.getByText(/có thể đã chuyển tiền/)).toBeInTheDocument();
    await click("Trả lại");
    expect(screen.getByLabelText(/Đã đối chiếu sao kê/)).toBeInTheDocument();
  });

  it("warns that the owner changed the account, for a manual transfer only", async () => {
    await open(held({ bankAccountChangedSinceClaim: true }));
    expect(screen.getByText(/đã đổi tài khoản sau khi/)).toBeInTheDocument();
  });

  it("exposes nothing to pay with while the transfer is automatic", async () => {
    await open(held({ automatic: true, bankAccountChangedSinceClaim: true }));
    expect(screen.getByText("Đang chuyển tự động")).toBeInTheDocument();
    expect(screen.queryByText("0011223344")).toBeNull();
    expect(screen.queryByText(/đã đổi tài khoản sau khi/)).toBeNull();
    expect(copyButtons()).toHaveLength(0);
  });

  it("asks to look a failed attempt up on payOS before paying by hand", async () => {
    stubChannel({ transfers: [transferOf({ referenceId: "PO-9-1" })] });
    const claim = vi.spyOn(payoutsApi, "claim").mockResolvedValue(held());
    await open(payoutOf({ status: "FAILED" }));
    await click("Nhận chuyển tay");
    await screen.findByLabelText(/Đã tra/);
    await click("Xác nhận nhận chuyển tay");
    expect(await screen.findByText("Cần kiểm tra trên payOS trước.")).toBeInTheDocument();
    expect(claim).not.toHaveBeenCalled();
    fireEvent.click(screen.getByLabelText(/Đã tra PO-9-1 trên payOS/));
    await click("Xác nhận nhận chuyển tay");
    await waitFor(() => expect(claim).toHaveBeenCalledTimes(1));
  });

  it("reads the attempts again when an automatic transfer fails", async () => {
    // The history was last read before the failure.
    const history = stubChannel({ transfers: [transferOf({ status: "SENT" })] });
    const detail = await open(held({ automatic: true, bank: null }));
    await screen.findByText(/RF-9-1-ab12/);
    history.mockImplementation(() => later([transferOf()]));
    detail.mockImplementation(() => later(payoutOf({ status: "FAILED" })));
    const claim = vi.spyOn(payoutsApi, "claim").mockResolvedValue(held());
    void client.refetchQueries({ queryKey: payoutKey(9) });
    expect(await screen.findByText("Chuyển lỗi")).toBeInTheDocument();
    await click("Nhận chuyển tay");
    expect(await screen.findByLabelText(/Đã tra RF-9-1-ab12 trên payOS/)).toBeInTheDocument();
    expect(claim).not.toHaveBeenCalled();
  });

  it("offers nothing to pay with from a copy kept since an earlier visit", async () => {
    vi.spyOn(payoutsApi, "detail").mockImplementation(() => new Promise(() => undefined));
    client = new QueryClient();
    client.setQueryData(payoutKey(9), held());
    show();
    expect(await screen.findByText(/Nếu chưa chuyển tiền, đừng chuyển/)).toBeInTheDocument();
    expect(copyButtons()).toHaveLength(0);
    expect(button("Trả lại")).toBeDisabled();
  });

  it("cannot be closed while a transfer is being approved", async () => {
    vi.spyOn(transfersApi, "approve").mockImplementation(() => new Promise(() => undefined));
    await open(payoutOf());
    await click("Duyệt chuyển tự động");
    fireEvent.click(await screen.findByRole("button", { name: "Duyệt và chuyển tiền" }));
    await waitFor(() => expect(button("Đóng")).toBeDisabled());
    fireEvent.keyDown(screen.getByText("SHB-09"), { key: "Escape", keyCode: 27 });
    expect(onClose).not.toHaveBeenCalled();
  });

  it("asks again about an attempt that failed after the tick", async () => {
    const history = stubChannel({ transfers: [transferOf({ referenceId: "PO-1" })] });
    const claim = vi.spyOn(payoutsApi, "claim").mockResolvedValue(held());
    await open(payoutOf({ status: "FAILED" }));
    await click("Nhận chuyển tay");
    fireEvent.click(await screen.findByLabelText(/Đã tra PO-1 trên payOS/));
    // Meanwhile another admin approved it, and that failed as well.
    history.mockResolvedValue(["PO-2", "PO-1"].map((referenceId, id) => transferOf({ id, referenceId })));
    await click("Xác nhận nhận chuyển tay");
    expect(await screen.findByLabelText(/Đã tra PO-2, PO-1 trên payOS/)).not.toBeChecked();
    expect(claim).not.toHaveBeenCalled();
  });

  it("does not claim an old waiting copy whose transfer has failed since", async () => {
    const history = stubChannel();
    const claim = vi.spyOn(payoutsApi, "claim").mockResolvedValue(held());
    await open(payoutOf());
    await waitFor(() => expect(button("Nhận chuyển tay")).toBeEnabled());
    history.mockResolvedValue([transferOf({ referenceId: "PO-1" })]);
    await click("Nhận chuyển tay");
    expect(await screen.findByLabelText(/Đã tra PO-1 trên payOS/)).toBeInTheDocument();
    expect(claim).not.toHaveBeenCalled();
  });

  it("shows what is needed to judge a no-show", async () => {
    await open(payoutOf({ source: "NO_SHOW", guestReplied: true }));
    expect(screen.getByText("Khách có phản hồi")).toBeInTheDocument();
    expect(screen.getByText("3 / 40 đơn đã kết thúc")).toBeInTheDocument();
  });
});
