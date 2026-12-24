import { axiosClient } from "@shared/services";
import { getAccessToken } from "./auth.storage";
import { AUTH_ENDPOINT } from "./auth.endpoints";
import type { UnlockRequest } from "@shared/types";
import type {
  AskUnlockInput,
  AuthResponse,
  ChangePasswordRequest,
  LoginRequest,
  ResetPasswordRequest,
  SendOtpRequest,
  UpdateProfileRequest,
  User,
  VerifyOtpRequest,
  VerifyOtpResponse,
} from "../types";

export const normalizeUser = (raw: User): User => {
  const fullName = raw.profile?.fullName ?? raw.fullName ?? "";
  const phoneNumber = raw.profile?.phoneNumber ?? raw.phoneNumber ?? "";
  const avatarUrl = raw.profile?.avatarUrl ?? raw.avatarUrl ?? undefined;

  return {
    ...raw,
    profile: {
      fullName,
      phoneNumber,
      ...(avatarUrl ? { avatarUrl } : {}),
    },
    fullName,
    phoneNumber,
    ...(avatarUrl ? { avatarUrl } : {}),
  };
};

export const authApi = {
  async signIn(payload: LoginRequest): Promise<AuthResponse> {
    const { data } = await axiosClient.post<AuthResponse>(
      AUTH_ENDPOINT.signIn,
      {
        ...payload,
        email: payload.email.trim(),
        audience: "cms",
      },
    );
    return {
      ...data,
      user: data.user ? normalizeUser(data.user) : undefined,
    };
  },

  /** For someone who cannot sign in: the password proves the account is theirs. */
  async askUnlock(input: AskUnlockInput): Promise<UnlockRequest> {
    const { data } = await axiosClient.post<UnlockRequest>(
      AUTH_ENDPOINT.unlockRequests,
      input,
    );
    return data;
  },

  async logout(refreshToken?: string | null): Promise<{ message: string }> {
    const { data } = await axiosClient.post<{ message: string }>(
      AUTH_ENDPOINT.logout,
      refreshToken ? { refreshToken } : {},
    );
    return data;
  },

  async getCurrentUser(): Promise<User> {
    const { data } = await axiosClient.get<User>(AUTH_ENDPOINT.currentUser);
    return normalizeUser(data);
  },

  async updateProfile(payload: UpdateProfileRequest): Promise<User> {
    const { data } = await axiosClient.patch<User>(
      AUTH_ENDPOINT.currentUser,
      payload,
    );
    return normalizeUser(data);
  },

  async changePassword(
    payload: ChangePasswordRequest,
  ): Promise<{ message: string }> {
    const { data } = await axiosClient.post<{ message: string }>(
      AUTH_ENDPOINT.changePassword,
      payload,
    );
    return data;
  },

  async sendOtp(
    payload: SendOtpRequest,
  ): Promise<{ success: boolean; message: string }> {
    const { data } = await axiosClient.post<{
      success: boolean;
      message: string;
    }>(AUTH_ENDPOINT.otpSend, {
      ...payload,
      email: payload.email.trim(),
    });
    return data;
  },

  async verifyOtp(payload: VerifyOtpRequest): Promise<VerifyOtpResponse> {
    const { data } = await axiosClient.post<VerifyOtpResponse>(
      AUTH_ENDPOINT.otpVerify,
      {
        ...payload,
        email: payload.email.trim(),
        otp: payload.otp.trim(),
      },
    );
    return data;
  },

  async resetPassword(
    payload: ResetPasswordRequest,
  ): Promise<{ message: string }> {
    const { data } = await axiosClient.post<{ message: string }>(
      AUTH_ENDPOINT.resetPassword,
      payload,
    );
    return data;
  },

  async refreshToken(refreshToken: string): Promise<AuthResponse> {
    const { data } = await axiosClient.post<AuthResponse>(
      AUTH_ENDPOINT.refreshToken,
      {
        refreshToken,
      },
    );
    return data;
  },

  hasAccessToken(): boolean {
    return Boolean(getAccessToken());
  },
};
