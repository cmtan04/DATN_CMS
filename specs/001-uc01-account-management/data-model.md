# Data Model & Validation Rules: Web CMS `UC-01` (`cms-datn`)

**Feature**: `001-uc01-account-management` | **Date**: `2026-12-17`
**Source Contract**: `be-datn/specs/001-uc01-account-management/contracts/uc01-auth-user-otp.md`

---

## 1. Entities & Client DTOs

### `User` & `UserProfile` (`src/modules/auth/types/index.ts`)
- **`User.id`**: `number` — primary identifier.
- **`User.email`**: `string` — read-only display email (`maxLength: 255`).
- **`User.userRole`**: `number` (`0 = ADMIN`, `1 = OWNER`, `2 = USER/CUSTOMER`) — CMS allows only `0` or `1`.
- **`User.status`**: `number` (`0 = INACTIVE`, `1 = ACTIVE`, `2 = BLOCKED`) — optional on partial legacy responses, `1` for active CMS users.
- **`User.ownerRequestStatus`**: `number` (`0 = NONE`, `1 = PENDING`, `2 = APPROVED`, `3 = REJECTED`).
- **`User.ownerId`**: `string | number | undefined` — optional derived/backend owner identifier.
- **`User.profile`**: `UserProfile` (normalized from backend `profile`, with defensive fallback if a legacy object has flat fields):
  - **`UserProfile.fullName`**: `string` — required on edit, trimmed, `1..255` chars.
  - **`UserProfile.phoneNumber`**: `string` — required on edit, trimmed, `1..50` chars, matches `/^(\+84|0)[0-9]{8,10}$/`.
  - **`UserProfile.avatarUrl`**: `string | undefined` — optional valid URL (`<= 500` chars).
- **Explicit Exclusion**: No `bio` field on `User` or `UserProfile` (`Q-03`).

### `LoginRequest` & `AuthResponse` (`UC-01.1`)
- **`LoginRequest.email`**: `string` — required, valid email format, trimmed, `maxLength: 255`.
- **`LoginRequest.password`**: `string` — required, non-empty.
- **`LoginRequest.rememberMe`**: `boolean | undefined` — optional UI preference.
- **`LoginRequest.audience`**: `"cms"` — always injected as `"cms"` by CMS `authApi.signIn`.
- **`AuthResponse.accessToken`**: `string | undefined` — short-lived access JWT (`aud = "cms"`).
- **`AuthResponse.refreshToken`**: `string | undefined` — refresh JWT (`aud = "cms"`).
- **`AuthResponse.user`**: `User | undefined`.
- **`AuthResponse.message`**: `string | undefined`.

### `UpdateProfileRequest` (`UC-01.4`)
- **`UpdateProfileRequest.fullName`**: `string | undefined` — trimmed, non-empty when present, `maxLength: 255`.
- **`UpdateProfileRequest.phoneNumber`**: `string | undefined` — trimmed, non-empty when present, `maxLength: 50`, matches `/^(\+84|0)[0-9]{8,10}$/`.
- **`UpdateProfileRequest.avatarUrl`**: `string | undefined` — trimmed valid URL (`http://` or `https://`), `maxLength: 500`.
- **Payload Invariant**: At least one of `fullName`, `phoneNumber`, or `avatarUrl` MUST be provided in `PATCH /users/me`.

### `ChangePasswordRequest` (`UC-01.3`)
- **`ChangePasswordRequest.currentPassword`**: `string` — required, non-empty.
- **`ChangePasswordRequest.newPassword`**: `string` — required, `6..255` chars, matches `/^(?=.*[A-Za-z])(?=.*\d).+$/` (at least 1 letter and 1 digit).
- **`ChangePasswordRequest.confirmPassword`**: `string` — required on UI form and sent in payload; MUST match `ChangePasswordRequest.newPassword`.

### `SendOtpRequest`, `VerifyOtpRequest`, `VerifyOtpResponse` (`UC-01.5`, `UC-01.7`)
- **`SendOtpRequest.email`**: `string` — required, valid email, trimmed, `maxLength: 255`.
- **`SendOtpRequest.purpose`**: `"RESET" | "OWN"` — `"RESET"` for forgot password, `"OWN"` for owner registration.
- **`VerifyOtpRequest.email`**: `string` — required, valid email, trimmed, `maxLength: 255`.
- **`VerifyOtpRequest.otp`**: `string` — required, exact 6 numeric digits (`/^\d{6}$/`).
- **`VerifyOtpRequest.purpose`**: `"RESET" | "OWN"`.
- **`VerifyOtpResponse.success`**: `boolean`.
- **`VerifyOtpResponse.message`**: `string`.
- **`VerifyOtpResponse.resetToken`**: `string | undefined` — 5-minute single-use token returned for `RESET` and `OWN`.

### `ResetPasswordRequest` (`UC-01.5`)
- **`ResetPasswordRequest.resetToken`**: `string` — required, obtained from `POST /otp/verify` (`purpose: "RESET"`).
- **`ResetPasswordRequest.password`**: `string` — required, `6..255` chars, matches `/^(?=.*[A-Za-z])(?=.*\d).+$/`.
- **UI Confirmation Rule (`UC-01.5` form)**: UI requires a `confirmPassword` input matching `ResetPasswordRequest.password` before submitting `POST /auth/reset-password`.

### `OwnerRegisterRequest` & `OwnerRegisterResponse` (`UC-01.7`)
- **`OwnerRegisterRequest.fullName`**: `string` — required, trimmed, `1..255` chars.
- **`OwnerRegisterRequest.email`**: `string` — required, trimmed, valid email, `maxLength: 255`.
- **`OwnerRegisterRequest.phoneNumber`**: `string` — required, trimmed, `1..50` chars, matches `/^(\+84|0)[0-9]{8,10}$/`.
- **`OwnerRegisterRequest.password`**: `string` — required, `6..255` chars, matches `/^(?=.*[A-Za-z])(?=.*\d).+$/`.
- **UI Confirmation Rule (`UC-01.7` form)**: UI requires a `confirmPassword` input matching `OwnerRegisterRequest.password` before requesting OTP or submitting registration.
- **`OwnerRegisterRequest.businessName`**: `string` — required, trimmed, `1..255` chars.
- **`OwnerRegisterRequest.businessAddress`**: `string` — required, trimmed, `1..500` chars.
- **`OwnerRegisterRequest.identityDocUrl`**: `string | undefined` — optional, trimmed, valid URL when non-empty, `maxLength: 500` (omit when blank).
- **`OwnerRegisterRequest.description`**: `string | undefined` — optional, trimmed, `maxLength: 2000` (omit when blank).
- **`OwnerRegisterRequest.verificationToken`**: `string | undefined` — required in CMS flow, returned by `POST /otp/verify` (`purpose: "OWN"`).
- **`OwnerRegisterRequest.otp`**: `string | undefined` — optional in TypeScript DTO solely for BE contract parity (omitted when `verificationToken` is sent).
- **`OwnerRegisterResponse.message`**: `string`.
- **`OwnerRegisterResponse.applicationId`**: `number`.
- **`OwnerRegisterResponse.ownerRequestStatus`**: `number` (`1 = PENDING`).

### `AvatarUploadInput` (`UC-01.4`)
- **`AvatarUploadInput.file`**: `File` — MIME type in `["image/jpeg", "image/png", "image/webp"]` (or server-returned `allowedMimeTypes`), byte size `<= maxFileSize` returned by `POST /upload/signature` (fallback `10 * 1024 * 1024`).

---

## 2. State Transitions

1. **CMS Auth Session State**:
   - `UNAUTHENTICATED` -> (`POST /auth/sign-in` `audience: "cms"` + `userRole in [0, 1]`) -> `AUTHENTICATED` (tokens persisted, `NotificationStream` connected).
   - `UNAUTHENTICATED` -> (`POST /auth/sign-in` returns `userRole === 2` or `403`) -> `UNAUTHENTICATED` (tokens purged immediately; stay on `/login` displaying role-rejection error banner; `/unauthorized` is reserved strictly for direct protected-route navigation with an invalid session).
   - `AUTHENTICATED` -> (`401` + valid refresh) -> `AUTHENTICATED` (new `accessToken` stored, reactive `accessToken` state updated so `NotificationStream` reconnects).
   - `AUTHENTICATED` -> (`401` + refresh fail OR `signOut()`) -> `UNAUTHENTICATED` (`localStorage` cleared, `queryClient.clear()`, SSE closed, redirect `/login`).
2. **Forgot Password (`UC-01.5`)**:
   - `Step 1 (Email)` -> `POST /otp/send` (`RESET`) -> `Step 2 (OTP + 60s cooldown)` -> `POST /otp/verify` (`RESET`) -> `Step 3 (New Password + resetToken)` -> `POST /auth/reset-password` -> `Success` -> `/login`.
3. **Owner Registration (`UC-01.7`)**:
   - `Step 1 (Account + Business Form)` -> `POST /otp/send` (`OWN`) -> `Step 2 (OTP + 60s cooldown)` -> `POST /otp/verify` (`OWN`) -> `POST /auth/owner-register` (`verificationToken`) -> `Step 3 (Pending Admin Approval Screen)` -> `/login`.
