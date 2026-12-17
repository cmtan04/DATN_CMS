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

export type OtpPurpose = "RESET" | "OWN";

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

export interface OwnerRegisterRequest {
  fullName: string;
  email: string;
  phoneNumber: string;
  password: string;
  businessName: string;
  businessAddress: string;
  identityDocUrl?: string;
  description?: string;
  verificationToken?: string;
  otp?: string;
}

export interface OwnerRegisterResponse {
  message: string;
  applicationId: number;
  ownerRequestStatus: number;
}
