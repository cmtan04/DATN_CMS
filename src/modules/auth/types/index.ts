import type { UnlockRequest } from "@shared/types";

export interface UserProfile {
  fullName: string;
  phoneNumber: string;
  avatarUrl?: string;
}

export interface User {
  id: number;
  email: string;
  userRole?: number;
  status?: number;
  ownerRequestStatus?: number;
  ownerId?: string | number;
  profile?: UserProfile;
  fullName?: string;
  phoneNumber?: string;
  avatarUrl?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface LoginRequest {
  email: string;
  password: string;
  rememberMe?: boolean;
  audience?: "cms";
}

/** Told only to someone who gave the right password. */
export interface AccountLock {
  /** Null for an account locked before reasons were saved. */
  reason: string | null;
  lockedAt: string | null;
  /** The newest one since the account was locked. */
  unlockRequest: UnlockRequest | null;
}

export interface AskUnlockInput {
  email: string;
  password: string;
  message: string;
}

export interface AuthResponse {
  accessToken?: string;
  refreshToken?: string;
  user?: User;
  message?: string;
}

export interface UpdateProfileRequest {
  fullName?: string;
  phoneNumber?: string;
  avatarUrl?: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
  confirmPassword?: string;
}

export type OtpPurpose = "RESET";

export interface SendOtpRequest {
  email: string;
  purpose?: OtpPurpose;
}

export interface VerifyOtpRequest {
  email: string;
  otp: string;
  purpose?: OtpPurpose;
}

export interface VerifyOtpResponse {
  success: boolean;
  message: string;
  resetToken?: string;
}

export interface ResetPasswordRequest {
  resetToken: string;
  password: string;
}
