# Research & Technical Decisions: Web CMS `UC-01` Account Management (`cms-datn`)

**Feature**: `001-uc01-account-management` | **Date**: `2026-12-17`

## 1. Codebase Discovery Summary

- **Auth Module (`src/modules/auth/`)**:
  - `auth.api.ts` only implements `signIn`, `getCurrentUser`, `refreshToken`, and `hasAccessToken`. Missing `logout`, `updateProfile`, `changePassword`, `sendOtp`, `verifyOtp`, `resetPassword`, and `ownerRegister`.
  - `auth.types` (`src/modules/auth/types/index.ts`) types `User` with flat `fullName`, `phoneNumber`, `avatarUrl` directly on `User`, whereas `be-datn` (`UserRepository.mapToCurrentUserResponse`) returns `{ id, email, userRole, status, ownerRequestStatus, profile: { fullName, phoneNumber, avatarUrl? } }`.
  - `AuthProvider.tsx` tracks `hasToken` boolean rather than the reactive `accessToken` string (`AppProviders.tsx:30` passes `getAccessToken()` on render, so token rotation/clear does not reliably update `useNotificationStream`).
  - `LoginPage/index.tsx:55-59` kiểm tra `getUserRoleName(user?.userRole)` sau khi lưu token và điều hướng tài khoản Customer sang `/unauthorized` **mà không** xóa token khỏi `localStorage`. Cần chuẩn hóa: giữ người dùng trên `/login` với cảnh báo `Alert` sau khi xóa sạch token (còn `/unauthorized` chỉ dùng khi `ProtectedRoute`/`CmsLayout` chặn truy cập trực tiếp bằng vai trò không hợp lệ).
  - `UnauthorizedPage/index.tsx:10-13` calls synchronous `signOut()` without awaiting server logout.
- **HTTP Client (`src/shared/services/axiosClient.ts`)**:
  - Implements single-flight 401 refresh (`isRefreshing` + `failedQueue`), clears `localStorage` on missing/failed `refreshToken`, **but** has no callback/event to notify `AuthProvider` and `queryClient` to reset auth state and redirect to `/login`.
  - `isAuthEndpoint` only skips `/auth/sign-in` and `/auth/refresh-token`; it should also skip `/auth/logout`, `/auth/reset-password`, `/auth/owner-register`, `/otp/send`, and `/otp/verify` so 401 responses on public/logout endpoints never trigger refresh loops.
- **Shared Chrome (`src/shared/components/SideBar/index.tsx`, `src/shared/components/Header/index.tsx`, `src/app/layouts/CmsLayout/index.tsx`)**:
  - `CmsLayout` renders `SideBar` directly (note: `Header/index.tsx` also exists in `src/shared/components/Header` and consumes `useAuth()` -> `user?.fullName` and `signOut()`).
  - `SideBar` reads `user?.fullName` (line 139) and displays a static `<Avatar icon={<UserOutlined />} />` without `src={user?.profile?.avatarUrl}` or click action to open profile/password settings.
  - Both `SideBar` (`line 74`) and `Header` (`line 42`) call `signOut()` synchronously inside `modal.confirm.onOk`.

## 2. Technical Decisions

### Decision 1: User DTO Normalization (`profile` nested + flat compatibility)
- **Decision**: Update `User` type in `src/modules/auth/types/index.ts` to match `be-datn` (`profile?: UserProfile` where `UserProfile = { fullName: string; phoneNumber: string; avatarUrl?: string }`, plus `status?: number` and `ownerRequestStatus?: number`), add a `normalizeUser(raw)` helper in `auth.api.ts` (handling both nested `profile` and any legacy flat fields defensively), and add pure `getUserDisplayName` / `getUserAvatarUrl` helpers in `src/shared/utils/userDisplay.ts` so `SideBar` and `Header` remain decoupled from `@modules/auth`.
- **Rationale**: Matches `be-datn` `GET /users/me` and `PATCH /users/me` response DTOs directly (`uc01-auth-user-otp.md` §3) without breaking `SideBar`, `Header`, or existing owner/admin pages.
- **Alternatives considered**: Keeping flat fields and flattening BE responses inside `auth.api.ts` — rejected because `UserProfile` nesting aligns with `OwnerResponseDto.profile` already used in `src/modules/admin/owners/`.

### Decision 2: Audience Scope & Auth Hygiene (`audience: 'cms'`, Customer Purge, Session-Expired Callback)
- **Decision**:
  1. Inject `audience: "cms"` inside `authApi.signIn` payload (`POST /auth/sign-in`).
  2. In `AuthProvider.signIn` and `currentUserQuery`, verify `getUserRoleName(userProfile.userRole)` is `"admin"` or `"owner"`; if null (e.g., `Customer`), immediately clear `localStorage` tokens, reset user/token state, set `authError`, and stay on `/login` showing the error `Alert` so tokens NEVER persist in `localStorage`. (`/unauthorized` remains only for `ProtectedRoute`/`CmsLayout` guards on direct route access.)
  3. Register a lightweight module-level `setSessionExpiredHandler` in `axiosClient.ts` (invoked when 401 refresh fails or no `refreshToken` exists on an authenticated request), wired inside `AuthProvider` to purge tokens, `setUser(null)`, `setAccessToken(null)`, `queryClient.clear()`, and redirect cleanly to `/login`.
  4. Make `signOut()` async: capture `accessToken` and `refreshToken` before clearing or send `{ refreshToken }` with Bearer header to `POST /auth/logout`, then inside `finally` execute `clearAuthToken()`, `setAccessToken(null)`, `setUser(null)`, `setAuthError("")`, and `queryClient.clear()`.
  5. Expose `accessToken` from `AuthProvider` (`useAuth()`) so `AppProviders.tsx` passes reactive `accessToken` to `useNotificationStream`.
- **Rationale**: Directly fulfills Constitution Principle II, `uc01-auth-user-otp.md` §1 & §4, and `UC-01.1`/`UC-01.2` exception flows (`5a`, `3a`, `4a`).
- **Alternatives considered**: Full-page `window.location.href = "/login"` inside `axiosClient.ts` — avoided as primary mechanism because callback + React state teardown avoids hard reloads in SPA and stays unit-testable in `vitest`/`jsdom`.

### Decision 3: Unified `AccountSettingsModal` for `UC-01.3` & `UC-01.4`
- **Decision**: Create one modal component `AccountSettingsModal` under `src/modules/auth/components/AccountSettingsModal/` with two Ant Design Tabs (`"Hồ sơ cá nhân"` and `"Đổi mật khẩu"`), mounted in `src/app/layouts/CmsLayout/index.tsx` and opened via an `onOpenAccountSettings` callback prop passed to `SideBar` (preserving unidirectional `app -> modules -> shared` boundaries per Constitution Principle I). Matches `UC-01.4` (`fullName`, `phoneNumber`, `avatarUrl` — zero `bio`) and `UC-01.3` (`currentPassword`, `newPassword`, `confirmPassword`).
- **Rationale**: Follows `ponytail` (one reusable component for both Admin and Owner roles instead of separate `/admin/profile` and `/owner/profile` routes) and keeps `roleMenuItems` unchanged. Matches `UC-01.4` (`fullName`, `phoneNumber`, `avatarUrl` — zero `bio`) and `UC-01.3` (`currentPassword`, `newPassword`, `confirmPassword`).
- **Alternatives considered**: Dedicated route pages `/admin/profile` and `/owner/profile` — rejected as unnecessary route/menu duplication when `SideBar` footer is persistent across all CMS screens.

### Decision 4: Avatar Upload (`UC-01.4`) vs Identity Document URL (`UC-01.7`)
- **Decision**:
  - For authenticated `UC-01.4`, reuse `POST /upload/signature` (`{ resourceType: "image", purpose: "general" }`) via a small shared helper `src/shared/services/upload.service.ts` that validates MIME (`image/jpeg`, `image/png`, `image/webp`) and file size (`<= maxFileSize`), uploads directly to Cloudinary `uploadUrl` using `FormData`, and returns `secure_url` to pass in `PATCH /users/me`.
  - For unauthenticated `UC-01.7` (`/register-owner`), provide an optional `identityDocUrl` URL input field (`max: 500`, AntD URL validation) because `be-datn`'s `POST /upload/signature` requires a Bearer JWT.
- **Rationale**: Strictly matches `be-datn` `CloudinaryController` auth boundaries (`@Controller('upload')` without `@Public()`) and `OwnerRegisterDto`.
- **Alternatives considered**: Adding `@Public()` to `POST /upload/signature` on BE — rejected because BE UC-01 is already frozen/committed at `0e42306` and unauthenticated public upload opens abuse surface.

### Decision 5: Public Auth Routes (`/forgot-password` & `/register-owner`)
- **Decision**: Add `ForgotPasswordPage` at `/forgot-password` (`UC-01.5`) and `OwnerRegisterPage` at `/register-owner` (`UC-01.7`), both wrapped in `PublicOnlyRoute` in `AppRouter.tsx` and linked from `LoginPage`. Extract a small shared `OtpCountdownButton` or hook `useOtpCooldown(60)` under `src/modules/auth/` so both OTP flows share the 60-second resend timer without duplication.
- **Rationale**: Follows Constitution Principle I (all auth screens under `src/modules/auth/`) and `ponytail` (shared 60s countdown logic across `UC-01.5` and `UC-01.7`).
- **Alternatives considered**: Inline modals inside `LoginPage` — rejected because `OwnerRegisterPage` contains 8+ form fields + OTP step and benefits from a dedicated route URL (`/register-owner`, `/forgot-password`) testable directly via Playwright.

### Decision 6: Unit & E2E Testing Stack
- **Decision**: Add `vitest`, `@testing-library/react`, `@testing-library/jest-dom`, `@testing-library/user-event`, and `jsdom` as `devDependencies` with `"test": "vitest run"` in `package.json`, configured in `vitest.config.ts` (reusing Vite aliases `@`, `@app`, `@modules`, `@shared`) and `src/test/setup.ts`. Keep Playwright E2E tests in `e2e/uc01-account.spec.ts` using deterministic `page.route("**/auth/**", ...)` / `page.route("**/users/**", ...)` / `page.route("**/otp/**", ...)` / `page.route("**/upload/**", ...)` mocks so E2E passes cleanly without requiring a live MySQL/SMTP server.
- **Rationale**: Explicitly approved by user in pre-flow confirmation; satisfies Constitution Principle V (`npm run lint`, `npm run build`, unit tests, `npm run test:e2e`).
- **Alternatives considered**: Jest + ts-jest — rejected because `cms-datn` uses Vite 8 + ESM + TypeScript 6 path aliases, where Vitest shares the Vite resolver natively with zero extra Babel/Jest config.
