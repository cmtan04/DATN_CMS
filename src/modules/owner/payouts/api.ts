import { axiosClient } from "@shared/services";
import type { PaginatedResponse } from "@shared/types";

/** The API reports a failed attempt as PENDING: the owner is still waiting. */
export type OwnerPayoutStatus = "PENDING" | "PROCESSING" | "PAID";

export interface OwnerPayout {
  id: number;
  bookingCode: string | null;
  locationName: string | null;
  amount: number;
  status: OwnerPayoutStatus;
  accountNumberMasked: string | null;
  transferReference: string | null;
  paidAt: string | null;
  createdAt: string;
}

export interface OwnerPayoutList extends PaginatedResponse<OwnerPayout> {
  summary: { pendingAmount: number; processingAmount: number; paidAmount: number };
}

export interface BankAccount {
  bankBin: string;
  bankName: string;
  accountNumberMasked: string;
  accountHolder: string;
  changedAt: string;
}

export interface BankAccountInput {
  bankBin: string;
  accountNumber: string;
  accountHolder: string;
  currentPassword: string;
}

export const ownerPayoutsKey = ["owner", "payouts"] as const;
export const bankAccountKey = [...ownerPayoutsKey, "bank-account"] as const;

export const ownerPayoutsApi = {
  async list(params: { page: number; limit: number; status?: string }) {
    const { data } = await axiosClient.get<OwnerPayoutList>("/owner/payouts", {
      params,
    });
    return data;
  },
  async bankAccount() {
    const { data } = await axiosClient.get<BankAccount | null>("/owner/bank-account");
    // An empty body, sent for "no account yet", arrives as "".
    return data || null;
  },
  async setBankAccount(input: BankAccountInput) {
    const { data } = await axiosClient.put<
      BankAccount & { processingPayouts: number }
    >("/owner/bank-account", input);
    return data;
  },
};
