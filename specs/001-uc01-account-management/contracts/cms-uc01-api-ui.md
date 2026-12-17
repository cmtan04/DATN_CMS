# CMS-to-Backend API & UI Contracts: `UC-01` (`cms-datn`)

**Feature**: `001-uc01-account-management` | **Date**: `2026-12-17`
**Backend Source**: `d:\DATN\CODE\be-datn\specs\001-uc01-account-management\contracts\uc01-auth-user-otp.md`

---

## 1. Auth & Session Endpoints

| UC | UI Trigger | Method & Path | Request Payload / Headers | Expected Behavior & UI Handling |
|---|---|---|---|---|
| `UC-01.1` | `LoginPage` submit | `POST /auth/sign-in` | `{ email, password, rememberMe, audience: "cms" }` | On `200`: persist tokens, fetch `GET /users/me`. If `userRole` is not `0` (`ADMIN`) or `1` (`OWNER`): immediately `clearAuthToken()`, reset auth state, set `authError`, and remain on `/login` showing the role-rejection `Alert` (never leave tokens in `localStorage`). On `401`/`403`: display backend error message via `getAuthErrorMessage` in `Alert`. |
| `UC-01.1` | `axiosClient` 401 interceptor | `POST /auth/refresh-token` | `{ refreshToken }` | Single-flight queue on `401` (excluding `/auth/sign-in`, `/auth/refresh-token`, `/auth/logout`, `/auth/reset-password`, `/auth/owner-register`, `/otp/*`). On `200`: persist `accessToken` (+ `refreshToken` if rotated), emit token update so `AuthProvider` updates `NotificationStream`. On error: purge tokens, call `onSessionExpired` -> reset `AuthProvider`, `queryClient.clear()`, navigate `/login`. |
| `UC-01.2` | `SideBar` / `Header` / `UnauthorizedPage` logout | `POST /auth/logout` | Header `Authorization: Bearer <accessToken>`, Body `{ refreshToken }` | Always runs `clearAuthToken()`, resets `AuthProvider` (`user = null`, `accessToken = null`), calls `queryClient.clear()`, closes SSE, navigates `/login` — even if `POST /auth/logout` returns `401`/network error. |

## 2. Profile & Password Endpoints (Authenticated CMS)

| UC | UI Trigger | Method & Path | Request Payload | Expected Behavior & UI Handling |
|---|---|---|---|---|
| `UC-01.4` | Open `AccountSettingsModal` / bootstrap | `GET /users/me` | Bearer JWT | Returns `{ id, email, userRole, status, ownerRequestStatus, profile: { fullName, phoneNumber, avatarUrl? } }`. Normalized into `AuthProvider` `user` and `["auth", "current-user"]` cache. |
| `UC-01.4` | Avatar file select in `AccountSettingsModal` | `POST /upload/signature` -> `POST <uploadUrl>` | `{ resourceType: "image", purpose: "general" }` -> Cloudinary `FormData` (`file`, `api_key`, `timestamp`, `signature`, `folder`) | Validates MIME + `maxFileSize` client-side before upload; sets returned `secure_url` as new `avatarUrl` preview/value; keeps old `avatarUrl` and shows error message on upload failure. |
| `UC-01.4` | Save profile tab in `AccountSettingsModal` | `PATCH /users/me` | `{ fullName?, phoneNumber?, avatarUrl? }` (trimmed; non-empty) | On unchanged submit, show warning `"Không có thông tin nào thay đổi."` without firing `PATCH /users/me`; on `200`, calls `setUser(updatedUser)` and updates `["auth", "current-user"]` query cache so `SideBar` updates immediately; surfaces backend `400` messages via `getAuthErrorMessage`. |
| `UC-01.3` | Submit password tab in `AccountSettingsModal` | `POST /users/me/change-password` | `{ currentPassword, newPassword, confirmPassword }` | Validates client-side (`min 6`, letter + digit, confirm match); on `200`: shows success toast & resets form; on `400`: keeps modal open & shows backend error message. |

## 3. Public OTP & Recovery / Owner Registration Endpoints

| UC | UI Trigger | Method & Path | Request Payload | Expected Behavior & UI Handling |
|---|---|---|---|---|
| `UC-01.5` | `ForgotPasswordPage` (`/forgot-password`) Step 1 & Resend | `POST /otp/send` | `{ email, purpose: "RESET" }` | On `200`: advance to OTP step, start 60s resend cooldown. On `404`: show `"Không tìm thấy tài khoản..."` / backend message. |
| `UC-01.5` | `ForgotPasswordPage` Step 2 | `POST /otp/verify` | `{ email, otp, purpose: "RESET" }` | Validates 6 digits; on `200`: store `resetToken`, advance to new password step; provides `"Quay lại"` action to return to Step 1 (email). On `400`/`404`: show error and keep on OTP step. |
| `UC-01.5` | `ForgotPasswordPage` Step 3 | `POST /auth/reset-password` | `{ resetToken, password }` | Validates `min 6`, letter + digit + confirm match; provides `"Quay lại"` action to return to Step 2 (OTP); on `200`: show result screen with `"Quay lại đăng nhập"` (`/login`). |
| `UC-01.7` | `OwnerRegisterPage` (`/register-owner`) Step 1 & Resend | `POST /otp/send` | `{ email, purpose: "OWN" }` | Validates all required account + business fields first; on `200`: advance to OTP step, start 60s cooldown. On `409`: show conflict message (existing owner/pending app). |
| `UC-01.7` | `OwnerRegisterPage` Step 2 | `POST /otp/verify` -> `POST /auth/owner-register` | `verify`: `{ email, otp, purpose: "OWN" }` -> `register`: `{ fullName, email, phoneNumber, password, businessName, businessAddress, identityDocUrl?, description?, verificationToken }` | Verifies OTP to obtain `verificationToken`, then submits `owner-register` using `verificationToken` (`otp` omitted from payload, preserved only as optional in TypeScript DTO for BE parity). On `201`: render pending-approval confirmation view (`applicationId`) with link back to `/login`. |

## 4. CMS Router Map

- `/login` (`PublicOnlyRoute`) -> `LoginPage` (links to `/forgot-password` and `/register-owner`)
- `/forgot-password` (`PublicOnlyRoute`) -> `ForgotPasswordPage`
- `/register-owner` (`PublicOnlyRoute`) -> `OwnerRegisterPage`
- `/unauthorized` -> `UnauthorizedPage` (awaiting async `signOut` before `/login` redirect)
- `/admin/*`, `/owner/*` (`ProtectedRoute` -> `CmsLayout` with `SideBar` -> opens `AccountSettingsModal`)
