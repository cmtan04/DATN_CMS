# Quickstart & Verification Guide: Web CMS `UC-01` (`cms-datn`)

**Feature**: `001-uc01-account-management` | **Date**: `2026-12-17`

## 1. Prerequisites

- Working directory: `d:\DATN\CODE\cms-datn`
- Node.js + npm dependencies installed (including `vitest`, `@testing-library/react`, `@testing-library/jest-dom`, `@testing-library/user-event`, `jsdom`, `@playwright/test`).
- Contract reference: `d:\DATN\CODE\cms-datn\specs\001-uc01-account-management\contracts\cms-uc01-api-ui.md`.

## 2. Automated Verification Commands

```powershell
Set-Location d:\DATN\CODE\cms-datn
npm run lint
npm run build
npm test
npm run test:e2e -- e2e/uc01-account.spec.ts e2e/smoke.spec.ts
```

## 3. End-to-End Validation Scenarios

1. **`UC-01.1` Sign-In & Role/Scope Isolation**:
   - Submit valid Owner or Admin credentials on `/login` -> verify `POST /auth/sign-in` receives `audience: "cms"` and redirects to `/owner/dashboard` or `/admin/dashboard` with `user.profile.fullName` rendered in `SideBar`.
   - Submit Customer credentials (`userRole: 2`) -> verify `localStorage` (`accessToken`, `refreshToken`) is completely empty after rejection.
   - Trigger `401` with expired/revoked `refreshToken` on an authenticated call -> verify tokens cleared and browser navigates to `/login`.
2. **`UC-01.2` Logout & Revocation**:
   - Click Logout in `SideBar` and confirm -> verify `POST /auth/logout` receives `{ refreshToken }` and Bearer token, `localStorage` is cleared, and browser navigates to `/login`.
   - Repeat when `POST /auth/logout` fails with `401` -> verify `localStorage` is still cleared and user returns to `/login`.
3. **`UC-01.3` & `UC-01.4` Profile Update & Change Password**:
   - Open `AccountSettingsModal` from `SideBar` footer (both expanded and collapsed) -> verify email is read-only and `fullName`/`phoneNumber` prefilled from `user.profile`.
   - Update `fullName`/`phoneNumber` -> verify `PATCH /users/me` omits `bio`, updates `SideBar` display name immediately.
   - Switch to Change Password tab -> verify weak/mismatched password errors client-side and valid submission calls `POST /users/me/change-password`.
4. **`UC-01.5` Forgot Password**:
   - Navigate `/login` -> `"Quên mật khẩu?"` (`/forgot-password`) -> submit email (`POST /otp/send` `purpose: "RESET"`) -> verify 6-digit OTP (`POST /otp/verify` `purpose: "RESET"`) -> submit new password (`POST /auth/reset-password`) -> verify success view & return to `/login`.
5. **`UC-01.7` Partner Owner Registration**:
   - Navigate `/login` -> `"Đăng ký trở thành Chủ cơ sở"` (`/register-owner`) -> fill account + business fields -> send OTP (`POST /otp/send` `purpose: "OWN"`) -> verify OTP (`POST /otp/verify` `purpose: "OWN"`) -> submit registration (`POST /auth/owner-register`) -> verify pending-approval screen and link to `/login`.
