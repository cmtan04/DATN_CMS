import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { App } from "antd";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { axiosClient } from "@shared/services";
import { ownerPayoutsApi, type BankAccount } from "../../api";
import { OwnerPayoutsPage } from ".";

const account: BankAccount = {
  bankBin: "970436",
  bankName: "Vietcombank",
  accountNumberMasked: "****3344",
  accountHolder: "TRAN CHU",
  changedAt: "2026-12-20T03:00:00.000Z",
};
const refusal = (status: number, message: string, config?: unknown) =>
  Object.assign(new Error(message), { config, response: { status, data: { message } } });

let client: QueryClient;
const open = (current: BankAccount | null, url = "/owner/payouts") => {
  vi.spyOn(ownerPayoutsApi, "bankAccount").mockResolvedValue(current);
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <App>
        <MemoryRouter initialEntries={[url]}>
          <OwnerPayoutsPage />
        </MemoryRouter>
      </App>
    </QueryClientProvider>,
  );
};
const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const fill = () => {
  type("Số tài khoản", "9988 776655");
  type("Tên chủ tài khoản", "tran moi");
  type("Mật khẩu hiện tại", "bi-mat-1");
};
const save = () => fireEvent.click(screen.getByRole("button", { name: /Lưu tài khoản/ }));

let list: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  vi.restoreAllMocks();
  vi.spyOn(axiosClient, "get").mockResolvedValue({
    data: [{ bin: "970436", name: "Vietcombank" }],
  });
  list = vi.spyOn(ownerPayoutsApi, "list").mockResolvedValue({
    data: [
      {
        id: 1,
        bookingCode: "SHB-01",
        locationName: "Nhà A",
        amount: 90_000,
        status: "PAID",
        accountNumberMasked: "****3344",
        transferReference: "FT77",
        paidAt: "2026-12-21T03:00:00.000Z",
        createdAt: "2026-12-20T03:00:00.000Z",
      },
    ],
    meta: { page: 1, limit: 10, total: 1, totalPages: 1 },
    summary: { pendingAmount: 111_000, processingAmount: 222_000, paidAmount: 333_000 },
  });
});

describe("OwnerPayoutsPage", () => {
  it("shows the payouts and what each group adds up to", async () => {
    open(account);
    expect(await screen.findByText("FT77")).toBeInTheDocument();
    for (const amount of [/111\.000/, /222\.000/, /333\.000/])
      expect(screen.getByText(amount)).toBeInTheDocument();
    expect(await screen.findByText("Vietcombank ****3344")).toBeInTheDocument();
  });

  it("does not send a status the API refuses", async () => {
    open(account, "/owner/payouts?status=FAILED");
    await screen.findByText("FT77");
    expect(list).toHaveBeenCalledWith({ page: 1, limit: 10, status: undefined });
  });

  it("asks for a bank account when there is none", async () => {
    open(null);
    fireEvent.click(await screen.findByRole("button", { name: "Khai tài khoản" }));
    save();
    expect(await screen.findByText("Vui lòng chọn ngân hàng.")).toBeInTheDocument();
    expect(screen.getByText("Vui lòng nhập mật khẩu hiện tại.")).toBeInTheDocument();
  });

  it("saves the new account and tells what still goes to the old one", async () => {
    const put = vi.spyOn(ownerPayoutsApi, "setBankAccount").mockResolvedValue({
      ...account,
      accountNumberMasked: "****6655",
      processingPayouts: 2,
    });
    open(account);
    fireEvent.click(await screen.findByRole("button", { name: "Đổi tài khoản" }));
    fill();
    save();
    expect((await screen.findAllByText("2 khoản vẫn đi theo tài khoản cũ")).length).toBeGreaterThan(0);
    expect(put.mock.calls[0][0]).toEqual({
      bankBin: "970436",
      accountNumber: "9988776655",
      accountHolder: "TRAN MOI",
      currentPassword: "bi-mat-1",
    });
  });

  it("clears only the password when it is wrong, and keeps it nowhere", async () => {
    vi.spyOn(ownerPayoutsApi, "setBankAccount").mockImplementation(async (input) => {
      throw refusal(403, "Mật khẩu hiện tại không đúng", { data: JSON.stringify(input) });
    });
    open(account);
    fireEvent.click(await screen.findByRole("button", { name: "Đổi tài khoản" }));
    fill();
    save();
    expect(await screen.findByText("Mật khẩu hiện tại không đúng")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByLabelText("Mật khẩu hiện tại")).toHaveValue(""));
    expect(screen.getByLabelText("Số tài khoản")).toHaveValue("9988 776655");
    await waitFor(() => expect(client.getMutationCache().getAll()).toHaveLength(0));
  });

  it("refuses an account number the bank could not have", async () => {
    open(account);
    fireEvent.click(await screen.findByRole("button", { name: "Đổi tài khoản" }));
    fill();
    type("Số tài khoản", "12-34");
    save();
    expect(await screen.findByText(/Số tài khoản gồm 6–19/)).toBeInTheDocument();
  });
});
