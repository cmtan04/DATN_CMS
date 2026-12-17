---

description: "Actionable dependency-ordered task list for Web CMS UC-01 account management"
---

# Tasks: Quản lý tài khoản cá nhân trên Web CMS (UC-01)

**Input**: Design documents from `/specs/001-uc01-account-management/`

**Prerequisites**: `plan.md` (required), `spec.md` (required), `research.md`, `data-model.md`, `contracts/cms-uc01-api-ui.md`, `quickstart.md`

**Tests**: Automated unit tests (`vitest` + React Testing Library) and Playwright E2E tests (`e2e/uc01-account.spec.ts`) are explicitly requested by `spec.md` (`SC-006`), `constitution.md` Principle V, and `docs/task.md`.

**Organization**: Tasks are grouped by user story (`US1`–`US6`) so each story can be implemented and verified independently.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (`US1`–`US6`)
- Exact file paths included in every task

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Configure Vitest + React Testing Library unit test runner alongside existing ESLint, Vite build, and Playwright E2E setup

- [X] T001 Install `vitest`, `@testing-library/react`, `@testing-library/jest-dom`, `@testing-library/user-event`, and `jsdom` devDependencies and add `"test": "vitest run"` script in `package.json`
- [X] T002 [P] Create Vitest configuration with `jsdom` environment and Vite aliases (`@`, `@app`, `@modules`, `@shared`) in `vitest.config.ts`
- [X] T003 [P] Create test setup with `@testing-library/jest-dom/vitest`, `matchMedia`, and Ant Design mocks in `src/test/setup.ts` and allow test globals in `eslint.config.js`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core auth DTO normalization, shared validation rules, API endpoints, and HTTP session-expiry plumbing required by all UC-01 user stories

**⚠️ CRITICAL**: No user story implementation begins until this phase is complete

- [X] T004 [P] Define shared auth/profile/OTP/owner-register regex & length constants (including `EMAIL_MAX_LENGTH = 255`) in `src/modules/auth/constants/validation.ts` matching `data-model.md` constraints for `User.email`, `UserProfile.fullName`, `UserProfile.phoneNumber`, `UserProfile.avatarUrl`, `ChangePasswordRequest.newPassword`, `SendOtpRequest.email`, `VerifyOtpRequest.otp`, `OwnerRegisterRequest.email`, `OwnerRegisterRequest.businessName`, `OwnerRegisterRequest.businessAddress`, `OwnerRegisterRequest.identityDocUrl`, and `OwnerRegisterRequest.description`
- [X] T005 [P] Update TypeScript auth & user DTO interfaces in `src/modules/auth/types/index.ts` per `data-model.md` (`User.id`, `User.email`, `User.userRole`, `User.status`, `User.ownerRequestStatus`, `User.ownerId`, `User.profile`, `UserProfile.fullName`, `UserProfile.phoneNumber`, `UserProfile.avatarUrl`, `LoginRequest.email`, `LoginRequest.password`, `LoginRequest.rememberMe`, `LoginRequest.audience`, `AuthResponse.accessToken`, `AuthResponse.refreshToken`, `AuthResponse.user`, `AuthResponse.message`, `UpdateProfileRequest.fullName`, `UpdateProfileRequest.phoneNumber`, `UpdateProfileRequest.avatarUrl`, `ChangePasswordRequest.currentPassword`, `ChangePasswordRequest.newPassword`, `ChangePasswordRequest.confirmPassword`, `SendOtpRequest.email`, `SendOtpRequest.purpose`, `VerifyOtpRequest.email`, `VerifyOtpRequest.otp`, `VerifyOtpRequest.purpose`, `VerifyOtpResponse.success`, `VerifyOtpResponse.message`, `VerifyOtpResponse.resetToken`, `ResetPasswordRequest.resetToken`, `ResetPasswordRequest.password`, `OwnerRegisterRequest.fullName`, `OwnerRegisterRequest.email`, `OwnerRegisterRequest.phoneNumber`, `OwnerRegisterRequest.password`, `OwnerRegisterRequest.businessName`, `OwnerRegisterRequest.businessAddress`, `OwnerRegisterRequest.identityDocUrl`, `OwnerRegisterRequest.description`, `OwnerRegisterRequest.verificationToken`, `OwnerRegisterRequest.otp`, `OwnerRegisterResponse.message`, `OwnerRegisterResponse.applicationId`, `OwnerRegisterResponse.ownerRequestStatus`)
- [X] T006 [P] Add endpoint constants for `/auth/sign-in`, `/auth/logout`, `/auth/refresh-token`, `/auth/reset-password`, `/auth/owner-register`, `/users/me`, `/users/me/change-password`, `/otp/send`, and `/otp/verify` in `src/modules/auth/api/auth.endpoints.ts`
- [X] T007 Implement `normalizeUser`, `signIn` (injecting `LoginRequest.audience` = `"cms"` per `data-model.md`), `logout`, `getCurrentUser`, `updateProfile`, `changePassword`, `sendOtp`, `verifyOtp`, `resetPassword`, and `ownerRegister` in `src/modules/auth/api/auth.api.ts` (depends on T005, T006)
- [X] T008 [P] Add pure `getUserDisplayName` and `getUserAvatarUrl` helpers reading `User.profile` (`data-model.md` `UserProfile.fullName`, `UserProfile.avatarUrl`) in `src/shared/utils/userDisplay.ts` and export from `src/shared/utils/index.ts` (keeping `src/shared/` independent of `@modules/auth`)
- [X] T009 [P] Update `src/shared/services/axiosClient.ts` to skip 401 refresh on `/auth/sign-in`, `/auth/refresh-token`, `/auth/logout`, `/auth/reset-password`, `/auth/owner-register`, and `/otp/` and expose `setSessionExpiredHandler` / `setTokenRefreshedHandler` callbacks
- [X] T010 [P] Create shared Cloudinary signed image upload helper validating `AvatarUploadInput.file` (`data-model.md` `AvatarUploadInput.file` MIME & `maxFileSize`) via `POST /upload/signature` in `src/shared/services/upload.service.ts` and export from `src/shared/services/index.ts`
- [X] T011 Update `AuthContextValue` (`accessToken: string | null`, `signOut: () => Promise<void>`) in `src/modules/auth/context/authContext.ts`

**Checkpoint**: Foundation ready — user story phases can now execute in priority order (`US1` -> `US2` -> `US3` -> `US4` -> `US5` -> `US6`)

---

## Phase 3: User Story 1 - Đăng nhập cổng CMS & cô lập quyền truy cập (Priority: P1) 🎯 MVP

**Goal**: Đảm bảo đăng nhập Web CMS gửi `audience: "cms"`, chặn và dọn sạch token khi tài khoản `Customer` đăng nhập, hiển thị lỗi BE rõ ràng, và xử lý hết hạn refresh token sạch sẽ kèm kết nối SSE đồng bộ.

**Independent Test**: Chạy `AuthProvider.test.tsx` & `LoginPage.test.tsx` và kiểm thử đăng nhập Admin/Owner/Customer, refresh failure, và SSE token reactivity.

### Tests for User Story 1 ⚠️

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation**

- [X] T012 [P] [US1] Write unit tests for `AuthProvider` and `axiosClient` (`audience: "cms"`, `Customer` role token purge, concurrent-401 single-flight token refresh, session-expired callback clearing `queryClient`, reactive `accessToken`) in `src/modules/auth/providers/AuthProvider.test.tsx`
- [X] T013 [P] [US1] Write unit tests for `LoginPage` (`Admin`/`Owner` dashboard redirect, `Customer` rejection remaining on `/login` with role-rejection `Alert` + empty `localStorage`, and backend error `Alert`) in `src/modules/auth/pages/LoginPage/LoginPage.test.tsx`

### Implementation for User Story 1

- [X] T014 [US1] Update `AuthProvider.tsx` in `src/modules/auth/providers/AuthProvider.tsx` to store reactive `accessToken`, reject non-CMS `User.userRole` (`data-model.md` `User.userRole`) with immediate `clearAuthToken()` during both `signIn` (setting `authError`) and bootstrap `getCurrentUser`, and register `axiosClient` session-expired & token-refreshed handlers clearing `queryClient`
- [X] T015 [US1] Update `AppProviders.tsx` in `src/app/providers/AppProviders.tsx` to pass reactive `useAuth().accessToken` into `useNotificationStream`
- [X] T016 [US1] Update `LoginPage/index.tsx` in `src/modules/auth/pages/LoginPage/index.tsx` to trim `LoginRequest.email` (`data-model.md` `LoginRequest.email`, `LoginRequest.password`) and keep rejected non-CMS sign-ins on `/login` with `clearAuthToken()` + `authError` `Alert` (never storing tokens or navigating to `/unauthorized` from sign-in)

**Checkpoint**: User Story 1 passes unit tests and works independently as CMS auth MVP

---

## Phase 4: User Story 2 - Đăng xuất & vô hiệu hóa phiên làm việc (Priority: P1)

**Goal**: Đảm bảo `signOut` gọi `POST /auth/logout` kèm `{ refreshToken }` và Bearer header, luôn xóa sạch `localStorage`, xóa `queryClient.clear()`, ngắt SSE, và chuyển hướng `/login` kể cả khi API thu hồi lỗi hoặc phiên đã hết hạn.

**Independent Test**: Kiểm thử `signOut` trong `AuthProvider.test.tsx` (kịch bản thành công và lỗi 401/mạng) và bấm Đăng xuất từ `SideBar` / `UnauthorizedPage`.

### Tests for User Story 2 ⚠️

- [X] T017 [P] [US2] Add unit tests covering `signOut` server revocation (`POST /auth/logout` payload & headers), forced local/cache cleanup on logout API failure, and `SideBar` logout flow in `src/modules/auth/providers/AuthProvider.test.tsx`

### Implementation for User Story 2

- [X] T018 [US2] Implement async `signOut` calling `authApi.logout({ refreshToken })` with `finally` cleanup (`clearAuthToken()`, `setAccessToken(null)`, `setUser(null)`, `queryClient.clear()`) in `src/modules/auth/providers/AuthProvider.tsx`
- [X] T019 [P] [US2] Update `SideBar` logout handler (`await signOut()` before navigating to `/login`) and render `getUserDisplayName(user)` / `getUserAvatarUrl(user)` from `@shared/utils` in `src/shared/components/SideBar/index.tsx`
- [X] T020 [P] [US2] Update `Header` (`await signOut()`, `getUserDisplayName(user)` / `getUserAvatarUrl(user)` from `@shared/utils`, and accented Vietnamese logout/label copy) in `src/shared/components/Header/index.tsx` and `UnauthorizedPage` (`await signOut()`) in `src/modules/auth/pages/UnauthorizedPage/index.tsx`

**Checkpoint**: User Stories 1 and 2 pass independently with full session revocation hygiene

---

## Phase 5: User Story 3 - Xem & cập nhật hồ sơ cá nhân (Priority: P2)

**Goal**: Cho phép Admin và Owner mở `AccountSettingsModal` từ `SideBar` (cả mở rộng và thu gọn), xem email chỉ đọc, cập nhật `fullName`, `phoneNumber`, và tải lên `avatarUrl` qua Cloudinary (không có trường `bio`).

**Independent Test**: Chạy `AccountSettingsModal.test.tsx` kiểm tra prefill từ `user.profile`, validate họ tên/SĐT, upload ảnh đại diện, cập nhật ngay `SideBar`, và không có ô `bio`.

### Tests for User Story 3 ⚠️

- [X] T021 [P] [US3] Write unit tests for `AccountSettingsModal` profile tab (prefill from `User.profile`, validation rules, unchanged-submit warning `"Không có thông tin nào thay đổi."` without firing API, Cloudinary avatar upload success/failure preserving previous avatar, cache sync, no `bio` field) in `src/modules/auth/components/AccountSettingsModal/AccountSettingsModal.test.tsx` and for `SideBar` expanded & collapsed account-settings triggers in `src/shared/components/SideBar/SideBar.test.tsx`

### Implementation for User Story 3

- [X] T022 [US3] Create `AccountSettingsModal` component structure, styles, and Profile tab form in `src/modules/auth/components/AccountSettingsModal/index.tsx`, `src/modules/auth/components/AccountSettingsModal/styles.scss`, and `src/modules/auth/components/index.ts` enforcing `data-model.md` constraints for `User.email` (read-only), `UpdateProfileRequest.fullName`, `UpdateProfileRequest.phoneNumber`, `UpdateProfileRequest.avatarUrl`, `AvatarUploadInput.file`, and the `UpdateProfileRequest` payload invariant (at least one changed field required; show warning `"Không có thông tin nào thay đổi."` on no-op submit), syncing `setUser` and `["auth", "current-user"]` query cache on save
- [X] T023 [US3] Add optional `onOpenAccountSettings?: () => void` trigger prop to `SideBar` in `src/shared/components/SideBar/index.tsx` and `src/shared/components/SideBar/styles.scss` (for both expanded and collapsed footer states), and mount `AccountSettingsModal` in `src/app/layouts/CmsLayout/index.tsx` (without importing `@modules/auth` inside `src/shared/`)
- [X] T024 [US3] Export `AccountSettingsModal` and auth validation helpers from `src/modules/auth/index.ts`

**Checkpoint**: Profile viewing, avatar upload, and profile editing work for both Admin and Owner

---

## Phase 6: User Story 4 - Đổi mật khẩu tài khoản CMS (Priority: P2)

**Goal**: Cho phép Admin và Owner đổi mật khẩu ngay trong tab "Đổi mật khẩu" của `AccountSettingsModal`, kiểm tra độ mạnh mật khẩu + khớp xác nhận, và hiển thị lỗi backend khi sai mật khẩu hiện tại.

**Independent Test**: Chạy các test case tab Đổi mật khẩu trong `AccountSettingsModal.test.tsx` với mật khẩu hợp lệ, yếu, không khớp, và sai mật khẩu hiện tại.

### Tests for User Story 4 ⚠️

- [X] T025 [P] [US4] Add unit tests for `AccountSettingsModal` change-password tab (client strength/match validation, `POST /users/me/change-password` payload, form reset on success, server 400 error display) in `src/modules/auth/components/AccountSettingsModal/AccountSettingsModal.test.tsx`

### Implementation for User Story 4

- [X] T026 [US4] Implement Change Password tab in `src/modules/auth/components/AccountSettingsModal/index.tsx` enforcing `data-model.md` constraints for `ChangePasswordRequest.currentPassword`, `ChangePasswordRequest.newPassword`, and `ChangePasswordRequest.confirmPassword`, calling `authApi.changePassword`, resetting form on `200`, and showing `getAuthErrorMessage` error alert on failure

**Checkpoint**: User Stories 3 and 4 work cleanly in the unified `AccountSettingsModal`

---

## Phase 7: User Story 5 - Khôi phục mật khẩu qua Email OTP (Priority: P2)

**Goal**: Triển khai trang `/forgot-password` gồm 3 bước (`POST /otp/send` `RESET` -> `POST /otp/verify` `RESET` kèm đếm ngược 60s -> `POST /auth/reset-password`) liên kết từ `LoginPage`.

**Independent Test**: Chạy `ForgotPasswordPage.test.tsx` xác minh đủ 3 bước, xử lý email 404, OTP sai/hết hạn + gửi lại sau 60s, và hoàn tất về `/login`.

### Tests for User Story 5 ⚠️

- [X] T027 [P] [US5] Write unit tests for `ForgotPasswordPage` (3-step flow, back-to-previous-step navigation on Steps 2–3, 404 unregistered email, 60s OTP resend cooldown, invalid OTP error, weak/mismatched password validation, success screen link to `/login`) in `src/modules/auth/pages/ForgotPasswordPage/ForgotPasswordPage.test.tsx`

### Implementation for User Story 5

- [X] T028 [P] [US5] Create shared `useOtpCooldown` 60-second resend timer hook in `src/modules/auth/hooks/useOtpCooldown.ts` and export from `src/modules/auth/hooks/index.ts`
- [X] T029 [US5] Implement 3-step `ForgotPasswordPage` in `src/modules/auth/pages/ForgotPasswordPage/index.tsx` and `src/modules/auth/pages/ForgotPasswordPage/styles.scss` enforcing `data-model.md` constraints for `SendOtpRequest.email`, `SendOtpRequest.purpose` (`"RESET"`), `VerifyOtpRequest.email`, `VerifyOtpRequest.otp`, `VerifyOtpRequest.purpose`, `VerifyOtpResponse.resetToken`, `ResetPasswordRequest.resetToken`, `ResetPasswordRequest.password`, UI `confirmPassword === password` confirmation rule, and back-to-previous-step controls on Steps 2–3
- [X] T030 [US5] Export `ForgotPasswordPage` in `src/modules/auth/pages/index.ts`, register `/forgot-password` under `PublicOnlyRoute` in `src/app/router/AppRouter.tsx`, and link `"Quên mật khẩu?"` to `/forgot-password` in `src/modules/auth/pages/LoginPage/index.tsx`

**Checkpoint**: Forgot Password flow (`/forgot-password`) works end-to-end independently

---

## Phase 8: User Story 6 - Đăng ký trở thành Chủ cơ sở qua Email OTP (Priority: P2)

**Goal**: Triển khai trang `/register-owner` thu thập thông tin cá nhân + cơ sở kinh doanh, xác thực Email OTP mục đích `OWN` (`POST /otp/send` -> `POST /otp/verify`), gọi `POST /auth/owner-register`, và hiển thị kết quả chờ Admin duyệt.

**Independent Test**: Chạy `OwnerRegisterPage.test.tsx` xác minh validate các trường bắt buộc/tùy chọn, OTP `OWN`, xử lý `409` xung đột, giữ dữ liệu form khi lỗi OTP, và màn hình chờ duyệt.

### Tests for User Story 6 ⚠️

- [X] T031 [P] [US6] Write unit tests for `OwnerRegisterPage` (required & optional field validation, `OWN` OTP send/verify + 60s resend, `POST /auth/owner-register` payload omitting blank optional fields, `409` conflict message, pending approval confirmation view) in `src/modules/auth/pages/OwnerRegisterPage/OwnerRegisterPage.test.tsx`

### Implementation for User Story 6

- [X] T032 [US6] Implement `OwnerRegisterPage` in `src/modules/auth/pages/OwnerRegisterPage/index.tsx` and `src/modules/auth/pages/OwnerRegisterPage/styles.scss` enforcing `data-model.md` constraints for `OwnerRegisterRequest.fullName`, `OwnerRegisterRequest.email`, `OwnerRegisterRequest.phoneNumber`, `OwnerRegisterRequest.password`, UI `confirmPassword === password` rule, `OwnerRegisterRequest.businessName`, `OwnerRegisterRequest.businessAddress`, `OwnerRegisterRequest.identityDocUrl`, `OwnerRegisterRequest.description`, `OwnerRegisterRequest.verificationToken` (with `OwnerRegisterRequest.otp` optional only in TS DTO for BE parity and omitted from payload), `SendOtpRequest.email`, `SendOtpRequest.purpose` (`"OWN"`), `VerifyOtpRequest.email`, `VerifyOtpRequest.otp`, `VerifyOtpRequest.purpose` (`"OWN"`), and handling `OwnerRegisterResponse.applicationId` / `OwnerRegisterResponse.ownerRequestStatus`
- [X] T033 [US6] Export `OwnerRegisterPage` in `src/modules/auth/pages/index.ts`, register `/register-owner` under `PublicOnlyRoute` in `src/app/router/AppRouter.tsx`, and link `"Đăng ký trở thành Chủ cơ sở"` to `/register-owner` in `src/modules/auth/pages/LoginPage/index.tsx`

**Checkpoint**: All 6 CMS UC-01 user stories are implemented and unit-tested independently

---

## Phase 9: Polish, E2E Verification & Audit Sync

**Purpose**: End-to-end Playwright verification across all UC-01 flows, quality gates, and repository status doc updates

- [X] T034 [P] Create comprehensive Playwright E2E test suite covering `UC-01.1` (Admin/Owner login + `audience: "cms"`, Customer rejection + empty `localStorage`, 401 refresh failure redirect), `UC-01.2` (logout API + cache/token cleanup + resilient logout on 401), `UC-01.3` & `UC-01.4` (`AccountSettingsModal` profile update + avatar upload + change password), `UC-01.5` (`/forgot-password` 3-step OTP), and `UC-01.7` (`/register-owner` `OWN` OTP + pending screen) in `e2e/uc01-account.spec.ts`
- [X] T035 Run full verification suite (`npm run lint`, `npm run build`, `npm test`, `npm run test:e2e`) in `d:\DATN\CODE\cms-datn` and confirm zero errors
- [X] T036 Post-verification audit sync (`SC-006`): Update UC-01 statuses to `[PASS]` with verification evidence in `docs/usecase-audit.md` and check off UC-01 in `docs/task.md`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: No dependencies — starts immediately.
- **Phase 2 (Foundational)**: Depends on Phase 1 (`T001`–`T003`) — BLOCKS all User Stories (`US1`–`US6`).
- **Phase 3 (`US1`)**: Depends on Phase 2 (`T004`–`T011`).
- **Phase 4 (`US2`)**: Depends on Phase 2 (`T008` `userDisplay.ts`) and `US1` (`T014` `AuthProvider` reactive session state).
- **Phase 5 (`US3`)**: Depends on Phase 2 (`T004`, `T005`, `T007`, `T008`, `T010`) and `US2` (`T019` `SideBar` refactor).
- **Phase 6 (`US4`)**: Depends on `US3` (`T022` `AccountSettingsModal` shell).
- **Phase 7 (`US5`) & Phase 8 (`US6`)**: Depend on Phase 2 (`T004`–`T007`) and `US1` (`T016` `LoginPage` refactor); `US5` and `US6` can run in parallel once `T028` (`useOtpCooldown`) is ready.
- **Phase 9 (Polish & E2E)**: Depends on `US1`–`US6` completion.

### Parallel Opportunities

- Phase 1: `T002` and `T003` parallel after `T001`.
- Phase 2: `T004`, `T005`, `T006`, `T008`, `T009`, `T010` parallel (`T007` follows `T005`/`T006`).
- Within each User Story: unit test task (`T012`/`T013`, `T021`, `T027`, `T031`) precedes implementation.
- `US5` (`T027`–`T030`) and `US6` (`T031`–`T033`) can share `T028` and execute in parallel across separate page directories.

### Implementation Strategy

1. Complete Phase 1 + Phase 2 to unlock all UC-01 slices.
2. Deliver MVP (`US1` + `US2`) for hardened CMS login, Customer token purge, and server-revoked logout.
3. Deliver authenticated self-service (`US3` + `US4`) inside unified `AccountSettingsModal`.
4. Deliver unauthenticated OTP self-service (`US5` + `US6`).
5. Validate via `npm run lint`, `npm run build`, `npm test`, and `npm run test:e2e`, then update `docs/usecase-audit.md` and `docs/task.md`.
