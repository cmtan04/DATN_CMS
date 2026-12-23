import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { App } from "antd";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { transfersApi, useTransfers, type Transfer } from "../../api";
import { refusal, stubChannel, transferOf } from "../../testUtils";
import { TransferHistory } from ".";

const onDone = vi.fn();
const onFailed = vi.fn();

function Harness() {
  const transfers = useTransfers("refunds", 9, "PROCESSING", false);
  return <TransferHistory transfers={transfers} onDone={onDone} onFailed={onFailed} />;
}

let client: QueryClient;
const open = async (...transfers: Transfer[]) => {
  stubChannel({ transfers });
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <App>
        <Harness />
      </App>
    </QueryClientProvider>,
  );
  return screen.findByRole("region", { name: "Lịch sử chuyển tự động" });
};
const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

beforeEach(() => {
  vi.restoreAllMocks();
  onDone.mockReset();
  onFailed.mockReset();
});

describe("TransferHistory", () => {
  it("lists every attempt with its result and the name the bank returned", async () => {
    const list = await open(
      transferOf({ id: 71, attempt: 2, status: "SUCCEEDED", recipientName: "LE VAN KHACH", bankReference: "FT9" }),
      transferOf({ errorMessage: "Sai số tài khoản" }),
    );
    expect(list).toHaveTextContent(/Lần 2.*Thành công.*LE VAN KHACH.*FT9.*Lần 1.*Lỗi.*Sai số tài khoản/);
    expect(within(list).queryByRole("button")).toBeNull();
  });

  it("requires the bank reference to conclude that the money was sent", async () => {
    const resolve = vi.spyOn(transfersApi, "resolve").mockResolvedValue({} as never);
    await open(transferOf({ status: "SENT", needsResolution: true }));
    type("Căn cứ kết luận", " Đã thấy trên payOS ");
    click("Gửi kết luận");
    expect(await screen.findByText("Vui lòng chọn kết quả.")).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText("Tiền đã chuyển"));
    await screen.findByLabelText("Mã giao dịch của ngân hàng");
    click("Gửi kết luận");
    expect(await screen.findByText("Vui lòng nhập mã giao dịch.")).toBeInTheDocument();

    type("Mã giao dịch của ngân hàng", " FT1 ");
    click("Gửi kết luận");
    fireEvent.click(await screen.findByRole("button", { name: "Xác nhận kết luận" }));
    await waitFor(() => expect(onDone).toHaveBeenCalled());
    expect(resolve).toHaveBeenCalledWith(70, {
      outcome: "SENT",
      transferReference: "FT1",
      note: "Đã thấy trên payOS",
    });
  });

  it("keeps what was typed when payOS says otherwise", async () => {
    const resolve = vi
      .spyOn(transfersApi, "resolve")
      .mockRejectedValue(refusal("Kết luận trái với trạng thái trên payOS"));
    await open(transferOf({ status: "SENT", needsResolution: true }));
    fireEvent.click(screen.getByLabelText("Tiền chưa chuyển"));
    await waitFor(() => expect(screen.queryByLabelText("Mã giao dịch của ngân hàng")).toBeNull());
    type("Căn cứ kết luận", "Không thấy lệnh");
    click("Gửi kết luận");
    fireEvent.click(await screen.findByRole("button", { name: "Xác nhận kết luận" }));

    expect(await screen.findByText(/Kết luận trái với trạng thái/)).toBeInTheDocument();
    expect(resolve).toHaveBeenCalledWith(70, { outcome: "NOT_SENT", note: "Không thấy lệnh" });
    expect(screen.getByLabelText("Căn cứ kết luận")).toHaveValue("Không thấy lệnh");
    expect(onFailed).toHaveBeenCalledTimes(1);
    expect(onDone).not.toHaveBeenCalled();
  });

  it("keeps a conclusion being typed when the history cannot be read again", async () => {
    await open(transferOf({ status: "SENT", needsResolution: true }));
    type("Căn cứ kết luận", "Sao kê");
    vi.spyOn(transfersApi, "history").mockRejectedValue(refusal("Mất kết nối", 503));
    void client.refetchQueries();
    expect(await screen.findByText("Mất kết nối")).toBeInTheDocument();
    expect(screen.getByLabelText("Căn cứ kết luận")).toHaveValue("Sao kê");
  });

  it("cancels a queued transfer after a confirmation", async () => {
    const cancel = vi.spyOn(transfersApi, "cancel").mockResolvedValue({} as never);
    await open(transferOf({ status: "QUEUED" }));
    click("Hủy lệnh");
    const confirm = await screen.findByRole("button", { name: "Xác nhận hủy lệnh" });
    expect(cancel).not.toHaveBeenCalled();
    fireEvent.click(confirm);
    await waitFor(() => expect(onDone).toHaveBeenCalled());
    expect(cancel).toHaveBeenCalledWith(70);
  });
});
