export const AUTH_ENDPOINT = {
  signIn: "/auth/sign-in",
  logout: "/auth/logout",
  refreshToken: "/auth/refresh-token",
  resetPassword: "/auth/reset-password",
  ownerRegister: "/auth/owner-register",
  currentUser: "/users/me",
  changePassword: "/users/me/change-password",
  otpSend: "/otp/send",
  otpVerify: "/otp/verify",
} as const;
