# Session Handoff Task Checklist — `cms-datn`

- **Updated**: `2026-12-21`
- **Branch**: `002-uc02-cms-notifications-header` (off `feat/ui-design-system-mock-mode` @ `e5bd1f2`)
- **Mock Mode**: Disabled (`VITE_USE_MOCK=false` in `.env`; verified `npm run lint` `0`, `npm run build` `0`, `npm test` `14/14` files / `42/42` tests, mocked E2E `7/7`, live full-stack E2E `2/2`, Independent Spec Reviewer `APPROVED`).
- **Audit Doc**: [usecase-audit.md](file:///d:/DATN/CODE/cms-datn/docs/usecase-audit.md) (`10 PASS / 13 PARTIAL / 7 MISMATCH / 2 MISSING / 14 N/A`; 32 CMS-applicable)
- **Gap Doc**: [gap-analysis.md](file:///d:/DATN/CODE/cms-datn/docs/gap-analysis.md)
- **Constitution**: [constitution.md](file:///d:/DATN/CODE/cms-datn/.specify/memory/constitution.md) (`v1.0.0`)

## Project Rules & Backend Alignment

1. **Backend UC-01 Contract Ready**: Align CMS auth/account calls with [uc01-auth-user-otp.md](file:///d:/DATN/CODE/be-datn/specs/001-uc01-account-management/contracts/uc01-auth-user-otp.md) (`audience: 'cms'`, no bio field in `UC-01.4`, required `businessName` + `businessAddress` and `OWN` OTP on `UC-01.7`).
2. **PASS Definition**: A UC reaches `[PASS]` ONLY when unit tests, mocked E2E, live full-stack E2E, `lint`/`build`/`typecheck`, and independent spec review all pass on the final changes.
3. **Test Retention Override (`d:\DATN`)**: Retain and commit all new test files (`*.test.*`, `e2e/**`). Never auto-`git push`.

## Roadmap & Task Checklist (`cms-datn`)

- [x] Bootstrap Spec Kit, `constitution.md` (`v1.0.0`), `docs/gap-analysis.md`, `docs/usecase-audit.md`
- [x] Finalize CMS UI redesign (`feat/ui-design-system-mock-mode` @ `e5bd1f2`: light/dark theme, redesigned `Header`, drawers, `QrCheckInOutModal`, `AdminCategoriesPage`, `AdminRefundsPage`, contrast fix in `docs/uc01-ui-review.md`)
- [x] **Pre-UC-02 Regression Fix (`UC-01.7` + UC-01 E2E re-verify)** -> `[PASS]` (`2026-12-21`)
  - Restored `<Link to="/register-owner">Đăng ký trở thành Chủ cơ sở</Link>` in `src/modules/auth/pages/LoginPage/index.tsx:269-274`.
  - Verified Playwright mocked (`e2e/uc01-account.spec.ts`: `4/4` passed) & live (`e2e/uc01-live-fullstack.spec.ts`: `1/1` passed) suites on `HEAD` with `VITE_USE_MOCK=false`.
- [x] **UC-02 (`UC-02.1`–`UC-02.3`; `2.4` N/A)** -> `[PASS]` (`2026-12-21`)
  - Ported `002-uc02-cms-notifications` (`314c487`) selectively onto redesigned `Header`: `NotificationBell`, `useNotifications`, `useMarkNotificationRead` (`onError`, cache-scope guard, 403/404 invalidation), `useNotificationStream` (`audience=cms`, `onopen` + terminal `onerror` reconcile, mock-mode branch kept), unit + mocked (`3/3`) + live E2E (`1/1`), Independent Spec Reviewer `APPROVED`.
- [ ] **NEXT -> UC-05 (`UC-05.2`, `UC-05.3`; `5.1` N/A)** *(blocked on BE UC-05)*
  - Add real QR webcam decoder (no stub stream), remove unconditional `SHB-20261221-01` demo tag, align check-in/out payloads & error messages, wire real bookings list, add tests.
- [ ] **UC-06 (`UC-06.2`–`UC-06.4`; `6.1` N/A)** *(blocked on BE UC-06)*
  - Remove `limit: 50` cap, move rating/reply filters server-side, display star breakdown & `repliedAt`, implement `UC-06.3` report modal (`POST /location-reviews/:id/report`), add tests.
- [ ] **UC-07 (`UC-07.1`–`UC-07.7`)** *(blocked on BE UC-07)*
  - Wire Cloudinary upload (images/video/edit), add `maxGuestCount`, pre-populate & submit `services` in edit mode, add flexible pricing rules, fix real `isActive`/`isLocked` toggle (drop silent catch at `useLocationQueries.ts:169-174`), replace unconditional `cmsMockService` on `OwnerCalendarPage`, `useOwnerBookings`, `useOwnerCustomers` + SSE, add tests.
- [ ] **UC-08 (`UC-08.1`–`UC-08.3`)** *(blocked on BE UC-08)*
  - Replace unconditional `cmsMockService` on Owner/Admin dashboards, reports & `AdminBookingsPage`; add filters + Excel/CSV export (`GET /*/reports/export`), add tests.
- [ ] **UC-09 (`UC-09.1`–`UC-09.4`)** *(blocked on BE UC-09)*
  - Replace unconditional `cmsMockService` on `useAdminUsers` (`GET /admin/users`, `PATCH /admin/users/:id/status`) + role filter + lock reason + self-lock guard; extend `AdminOwnersPage` with `tb_owner_application` fields + mandatory `rejectReason` + non-`PENDING` lock, add tests.
- [ ] **UC-10 (`UC-10.1`–`UC-10.4`)** *(blocked on BE UC-10)*
  - Remove silent catch fallback on `AdminLocationsPage` + map `isLocked` + lock reason modal; add `onError` on all 8 mutations & verify BE contracts on `AdminCategoriesPage`; add reported-reviews queue (`RESOLVED`/`DISMISSED`) on `AdminReviewsPage`; decouple `AdminRefundsPage` from `CmsMockRefund` and align DTO to `tb_refund_request`, display `cancellationFee`, add confirm modal + `onError`, add tests.
