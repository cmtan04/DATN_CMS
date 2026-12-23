import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { App } from "antd";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useUnconfirmed } from "@shared/hooks";
import { transfersApi, type ApprovalPreview } from "../../api";
import { refusal } from "../../testUtils";
import { ApproveAll } from ".";

const previewOf = (over: Partial<ApprovalPreview> = {}): ApprovalPreview => ({
  ids: [1, 2],
  fingerprint: "fp-all",
  count: 2,
  totalAmount: 300_000,
  balance: 1_000_000,
  configured: true,
  remaining: 0,
  items: [1, 2].map((id) => ({
    id,
    amount: id * 100_000,
    bankName: "Vietcombank",
    accountNumberMasked: `****000${id}`,
    accountHolder: `KHACH ${id}`,
  })),
  skipped: [],
  ...over,
});
/** Answers after a moment, as a network does. */
const answer = (preview: ApprovalPreview) => () =>
  new Promise<ApprovalPreview>((resolve) => setTimeout(() => resolve(preview), 5));

function Harness() {
  return <ApproveAll source="payouts" unconfirmed={useUnconfirmed()} />;
}
const open = () => {
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <App>
        <Harness />
      </App>
    </QueryClientProvider>,
  );
  fireEvent.click(screen.getByRole("button", { name: "Duyệt tất cả" }));
};
const submit = () => screen.getByRole("button", { name: /^(loading )?Duyệt( \d+ khoản.*)?$/ });

beforeEach(() => void vi.restoreAllMocks());

describe("ApproveAll", () => {
  it("shows what will be sent and approves exactly that list", async () => {
    vi.spyOn(transfersApi, "preview").mockImplementation(
      answer(previewOf({ remaining: 20, skipped: [{ id: 5, reason: "NO_SHOW_REVIEW" }] })),
    );
    const approveAll = vi
      .spyOn(transfersApi, "approveAll")
      .mockResolvedValue({ approved: 2, totalAmount: 300_000 });
    open();
    expect(await screen.findByText("KHACH 2")).toBeInTheDocument();
    expect(screen.getByText(/#5: Khách không đến/)).toBeInTheDocument();
    expect(screen.getByText("Còn 20 khoản cho lượt sau.")).toBeInTheDocument();

    fireEvent.click(submit());
    expect(await screen.findByText(/Đã duyệt 2 khoản, tổng 300\.000/)).toBeInTheDocument();
    expect(approveAll).toHaveBeenCalledTimes(1);
    expect(approveAll.mock.calls[0]).toMatchObject(["payouts", { ids: [1, 2], fingerprint: "fp-all" }]);
  });

  it.each<[string, Partial<ApprovalPreview>, RegExp]>([
    ["nothing can be paid", { ids: [], items: [], count: 0, totalAmount: 0 }, /Không có khoản nào/],
    ["the channel is not configured", { configured: false, balance: null }, /chưa được cấu hình/],
    ["the balance is unknown", { balance: null }, /Không đọc được số dư/],
    ["the balance is short", { balance: 100_000 }, /còn thiếu 200\.000/],
  ])("cannot be approved when %s", async (_, over, reason) => {
    vi.spyOn(transfersApi, "preview").mockImplementation(answer(previewOf(over)));
    open();
    expect(await screen.findByText(reason)).toBeInTheDocument();
    expect(submit()).toBeDisabled();
  });

  it("loads a new list after a refusal and asks to look again", async () => {
    vi.spyOn(transfersApi, "preview")
      .mockImplementationOnce(answer(previewOf()))
      .mockImplementation(answer(previewOf({ ids: [2], count: 1, totalAmount: 200_000, fingerprint: "new" })));
    vi.spyOn(transfersApi, "approveAll").mockRejectedValue(refusal("Danh sách đã thay đổi."));
    open();
    await screen.findByText("KHACH 1");
    fireEvent.click(submit());
    expect(await screen.findByText("Danh sách đã thay đổi.")).toBeInTheDocument();
    expect(await screen.findByText(/Hãy xem lại trước khi duyệt/)).toBeInTheDocument();
    await waitFor(() => expect(submit()).toHaveTextContent("Duyệt 1 khoản"));
    await waitFor(() => expect(submit()).toBeEnabled());
  });

  it("stays locked when the list cannot be read again after a lost answer", async () => {
    const preview = vi
      .spyOn(transfersApi, "preview")
      .mockImplementationOnce(answer(previewOf()));
    preview.mockRejectedValue(new Error("offline"));
    const approveAll = vi
      .spyOn(transfersApi, "approveAll")
      .mockRejectedValue(new Error("timeout"));
    open();
    await screen.findByText("KHACH 1");
    fireEvent.click(submit());
    expect(await screen.findByText(/Lần duyệt trước chưa rõ kết quả/)).toBeInTheDocument();
    await waitFor(() => expect(preview).toHaveBeenCalledTimes(2));
    expect(submit()).toBeDisabled();
    expect(approveAll).toHaveBeenCalledTimes(1);
  });

  it("reads the list again every time it is opened", async () => {
    const preview = vi.spyOn(transfersApi, "preview").mockImplementation(answer(previewOf()));
    open();
    await screen.findByText("KHACH 1");
    fireEvent.click(screen.getByRole("button", { name: "Đóng" }));
    await waitFor(() => expect(screen.queryByText("KHACH 1")).toBeNull());
    fireEvent.click(screen.getByRole("button", { name: "Duyệt tất cả" }));
    await waitFor(() => expect(preview).toHaveBeenCalledTimes(2));
  });
});
