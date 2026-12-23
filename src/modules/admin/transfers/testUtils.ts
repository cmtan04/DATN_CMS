import { vi } from "vitest";
import { axiosClient } from "@shared/services";
import { transfersApi, type ChannelBalance, type Transfer } from "./api";

export const transferOf = (over: Partial<Transfer> = {}): Transfer => ({
  id: 70,
  attempt: 1,
  referenceId: "RF-9-1-ab12",
  status: "FAILED",
  amount: 500_000,
  bankName: "Vietcombank",
  accountNumberMasked: "****3344",
  accountHolder: "LE KHACH",
  gatewayId: null,
  bankReference: null,
  recipientName: null,
  needsResolution: false,
  errorMessage: null,
  approvedBy: 1,
  resolvedBy: null,
  resolveNote: null,
  createdAt: "2026-12-21T03:00:00.000Z",
  completedAt: null,
  ...over,
});

export const refusal = (message: string, status = 409) =>
  Object.assign(new Error(String(status)), { response: { status, data: { message } } });

/** Stubs the reads every money screen makes. */
export const stubChannel = ({
  transfers = [],
  channel,
}: { transfers?: Transfer[]; channel?: Partial<ChannelBalance> } = {}) => {
  vi.spyOn(transfersApi, "balance").mockResolvedValue({
    configured: true,
    balance: 5_000_000,
    accountNumberMasked: "****1111",
    ...channel,
  });
  vi.spyOn(axiosClient, "get").mockResolvedValue({
    data: [
      { bin: "970436", name: "Vietcombank" },
      { bin: "970416", name: "ACB" },
    ],
  });
  return vi.spyOn(transfersApi, "history").mockResolvedValue(transfers);
};
