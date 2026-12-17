# Implementation Plan: Quản lý tài khoản cá nhân trên Web CMS (UC-01)

**Branch**: `001-uc01-account-management` | **Date**: `2026-12-17` | **Spec**: [spec.md](file:///d:/DATN/CODE/cms-datn/specs/001-uc01-account-management/spec.md)

**Input**: Feature specification from `/specs/001-uc01-account-management/spec.md`

## Summary

Hoàn thiện toàn bộ 6 Use Case thuộc phạm vi StayHub Web CMS trong nhóm `UC-01` (`UC-01.1` Đăng nhập & cô lập phiên `cms`, `UC-01.2` Đăng xuất & thu hồi phiên, `UC-01.3` Đổi mật khẩu, `UC-01.4` Cập nhật hồ sơ cá nhân, `UC-01.5` Khôi phục mật khẩu qua Email OTP, `UC-01.7` Đăng ký trở thành Chủ cơ sở qua Email OTP `OWN`; `UC-01.6` nằm ngoài phạm vi CMS). Kiến trúc tái sử dụng `AuthProvider`, `axiosClient`, `SideBar` và bổ sung `AccountSettingsModal` (2 tab cho cả Admin & Owner), 2 tuyến công khai `/forgot-password` và `/register-owner`, chuẩn hóa `user.profile`, kèm bộ kiểm thử đơn vị (Vitest + React Testing Library) và kiểm thử đầu-cuối (Playwright).

## Technical Context

**Language/Version**: TypeScript ~6.0.2, React 19.2.6, Vite 8.0.12
**Primary Dependencies**: Ant Design 6.4.3, `@ant-design/icons` 6.2.3, `@tanstack/react-query` 5.100.11, `react-router-dom` 7.15.1, Axios 1.16.1, Sass 1.100.0
**Storage**: Browser `localStorage` (`accessToken`, `refreshToken`) + Cloudinary direct image upload via Backend `/upload/signature`
**Testing**: Vitest + `@testing-library/react` + `@testing-library/jest-dom` + `@testing-library/user-event` + `jsdom` (unit/integration); Playwright `@playwright/test` 1.65.2 (E2E)
**Target Platform**: Modern Desktop Web Browsers (Chrome/Edge/Firefox)
**Project Type**: Single-page Web CMS application (`cms-datn`)
**Performance Goals**: Instant form validation feedback (< 50 ms), single-flight token refresh on concurrent 401 responses, immediate optimistic/cache sync on profile save
**Constraints**: Strict `aud = "cms"` isolation, zero `Customer` tokens retained in `localStorage`, zero `bio` field in profile (`Q-03`), Vietnamese accented UI copy, no unapproved edits outside protected test setup approved by user
**Scale/Scope**: 6 CMS Use Cases (`UC-01.1`–`UC-01.5`, `UC-01.7`), `src/modules/auth/`, `src/shared/`, `src/app/`, `e2e/`

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **Principle I — Module-Isolated Architecture & Role Separation**: PASS. All new auth APIs, validation constants, hooks, `AccountSettingsModal`, `ForgotPasswordPage`, and `OwnerRegisterPage` live inside `src/modules/auth/`. `AccountSettingsModal` is composed in `src/app/layouts/CmsLayout/index.tsx` and triggered via an `onOpenAccountSettings` callback on `SideBar`, while pure user display helpers (`getUserDisplayName`, `getUserAvatarUrl`) live in `src/shared/utils/userDisplay.ts` and the Cloudinary upload helper lives in `src/shared/services/upload.service.ts`—keeping `src/shared/` free of any `@modules/auth` dependency. Admin and Owner routes remain isolated.
- **Principle II — Strict CMS Session Isolation & Auth Hygiene**: PASS. `authApi.signIn` always sends `audience: "cms"`; non-CMS roles (`Customer`) trigger immediate `clearAuthToken()` and state teardown before routing/error display; `axiosClient` 401 refresh failure invokes a registered session-expired teardown callback resetting `AuthProvider` + `queryClient.clear()` + `/login`; `signOut` awaits `POST /auth/logout` and always clears tokens + `queryClient.clear()` in `finally`.
- **Principle III — Operational Reliability for Real-Time & QR Workflows**: PASS. `AuthProvider` exposes reactive `accessToken` so `AppProviders.tsx` reconnects/closes `useNotificationStream` (`EventSource`) on token rotation or logout. (QR check-in/out is UC-05, out of scope here.)
- **Principle IV — Design System Consistency & Type Safety**: PASS. Uses Ant Design 6 (`Form`, `Modal`, `Tabs`, `Steps`, `Input.OTP`, `Upload`, `Alert`, `Result`), module-scoped `.scss`, TanStack Query v5, and passes `tsc -b && vite build` + `eslint`.
- **Principle V — Pragmatic Verification & Simplicity**: PASS. Reuses `SideBar`, `getAuthErrorMessage`, shared `useOtpCooldown` hook, and single `AccountSettingsModal` for both roles (YAGNI). Includes Vitest unit tests + Playwright E2E `e2e/uc01-account.spec.ts`. Note: `package.json` modification for Vitest test script & devDependencies was explicitly pre-approved by the user.

*Post-Phase 1 Design Re-check*: All 5 Principles remain satisfied with zero violations; no `Complexity Tracking` exceptions required.

## Project Structure

### Documentation (this feature)

```text
specs/001-uc01-account-management/
├── plan.md              # This file (/speckit-plan command output)
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/
│   └── cms-uc01-api-ui.md
├── checklists/
│   ├── requirements.md
│   └── security-ux.md
└── tasks.md             # Phase 2 output (/speckit-tasks command)
```

### Source Code (repository root)

```text
d:\DATN\CODE\cms-datn\
├── package.json                                    # Add vitest/RTL devDependencies & "test" script (pre-approved)
├── eslint.config.js                                # Add Vitest test globals override
├── vitest.config.ts                                # Vitest + jsdom + Vite path aliases
├── docs/
│   ├── usecase-audit.md                            # Post-verification audit sync (UC-01 -> PASS)
│   └── task.md                                     # Post-verification checklist sync
├── src/
│   ├── test/
│   │   └── setup.ts                                # jest-dom + matchMedia/AntD mocks
│   ├── app/
│   │   ├── layouts/CmsLayout/index.tsx             # Mount AccountSettingsModal & pass onOpenAccountSettings to SideBar
│   │   ├── providers/AppProviders.tsx              # Reactive accessToken -> NotificationStream + sessionExpired handler
│   │   └── router/AppRouter.tsx                    # Add /forgot-password & /register-owner under PublicOnlyRoute
│   ├── shared/
│   │   ├── services/
│   │   │   ├── axiosClient.ts                      # Skip public/logout auth paths on 401 refresh; sessionExpired callback
│   │   │   ├── upload.service.ts                   # Shared Cloudinary signed image upload helper
│   │   │   └── index.ts
│   │   ├── utils/
│   │   │   ├── userDisplay.ts                      # Pure getUserDisplayName / getUserAvatarUrl helpers (no @modules/auth import)
│   │   │   └── index.ts
│   │   └── components/
│   │       ├── SideBar/
│   │       │   ├── index.tsx                       # Accept onOpenAccountSettings, use shared userDisplay helpers, await signOut
│   │       │   ├── SideBar.test.tsx                # Unit tests for expanded/collapsed account settings triggers & logout
│   │       │   └── styles.scss                     # Interactive footer profile trigger styling
│   │       └── Header/index.tsx                    # Sync shared userDisplay helpers, Vietnamese diacritics, async signOut
│   └── modules/
│       └── auth/
│           ├── index.ts                            # Export AccountSettingsModal & validation helpers
│           ├── api/
│           │   ├── auth.api.ts                     # signIn(aud:'cms'), logout, getCurrentUser (normalized), updateProfile, changePassword, sendOtp, verifyOtp, resetPassword, ownerRegister
│           │   ├── auth.endpoints.ts               # Centralized endpoint constants
│           │   ├── auth.errors.ts                  # Error message extractor
│           │   └── auth.storage.ts
│           ├── constants/
│           │   └── validation.ts                   # PASSWORD_REGEX, PHONE_REGEX, OTP_REGEX, EMAIL_MAX_LENGTH, length limits
│           ├── context/authContext.ts              # Expose accessToken + async signOut
│           ├── hooks/
│           │   ├── useOtpCooldown.ts               # Shared 60s resend countdown hook
│           │   └── index.ts
│           ├── providers/
│           │   ├── AuthProvider.tsx                # Enforce CMS role, purge non-CMS tokens, reactive accessToken, async signOut + queryClient.clear()
│           │   └── AuthProvider.test.tsx
│           ├── components/
│           │   ├── AccountSettingsModal/
│           │   │   ├── index.tsx                   # Tabs: Hồ sơ cá nhân (UC-01.4) & Đổi mật khẩu (UC-01.3)
│           │   │   ├── AccountSettingsModal.test.tsx
│           │   │   └── styles.scss
│           │   └── index.ts
│           ├── pages/
│           │   ├── LoginPage/
│           │   │   ├── index.tsx                   # Link /forgot-password & /register-owner; stay on /login & purge non-CMS tokens
│           │   │   └── LoginPage.test.tsx
│           │   ├── ForgotPasswordPage/
│           │   │   ├── index.tsx                   # 3-step OTP password reset (UC-01.5)
│           │   │   ├── ForgotPasswordPage.test.tsx
│           │   │   └── styles.scss
│           │   ├── OwnerRegisterPage/
│           │   │   ├── index.tsx                   # Business + Account + OWN OTP registration (UC-01.7)
│           │   │   ├── OwnerRegisterPage.test.tsx
│           │   │   └── styles.scss
│           │   ├── UnauthorizedPage/index.tsx      # Await signOut before /login
│           │   └── index.ts
│           └── types/index.ts                      # Nested UserProfile + OTP/Reset/OwnerRegister/UpdateProfile DTOs
└── e2e/
    ├── smoke.spec.ts
    └── uc01-account.spec.ts                        # Playwright E2E covering UC-01.1..01.5 & UC-01.7
```

**Structure Decision**: Single-project Vite/React feature-modular layout (`cms-datn`) matching `constitution.md` Principle I, keeping all domain logic in `src/modules/auth/` and reusable upload/layout hooks in `src/shared/`.

## Complexity Tracking

> No Constitution Check violations; table intentionally empty.
