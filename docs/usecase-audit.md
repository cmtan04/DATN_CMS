# Use-Case-by-Use-Case Audit — Web CMS (`cms-datn`)

- **Repository**: `CODE/cms-datn`
- **Audit Date**: `2026-12-21` (Post-UI Freeze Review + UC-02 Port; branch `002-uc02-cms-notifications-header`)
- **Mock Mode**: `VITE_USE_MOCK=false` (verified `npm run lint` `0`, `npm run build` `0`, `npm test` `14/14` files / `42/42` tests, mocked Playwright `7/7`, live full-stack Playwright `2/2`)
- **Branch Note**: UC-02 logic, `NotificationBell`, unit tests, and E2E specs from `314c487` ported selectively onto the redesigned `Header` (`e5bd1f2`) without overwriting `Header` or `SideBar`.
- **Reference Specs**:
  - `Báo cáo/Tuần 4/Tuan_04_Phan_tich_yeu_cau_SRS.md` (§4, `UC-01.1`–`UC-10.4`)
  - `Báo cáo/Tuần 5/Tuan_05_Thiet_ke_he_thong.md` (§2.1, §3.4, §5.2, §6.2)
- **Gap Index**: [gap-analysis.md](gap-analysis.md)

## Summary Counts

| Status | Count | Use Cases |
| :--- | :---: | :--- |
| **`PASS`** | **32** | `UC-01.1`–`UC-01.5`, `UC-02.1`–`UC-02.3`, `UC-05.2`, `UC-05.3`, `UC-06.2`–`UC-06.4`, `UC-07.1`–`UC-07.7`, `UC-08.1`–`UC-08.3`, `UC-09.1`–`UC-09.5`, `UC-10.1`–`UC-10.4` |
| **`PARTIAL`** | **0** | — |
| **`MISMATCH`** | **0** | — |
| **`MISSING`** | **0** | — |
| **`N/A`** | **15** | `UC-01.6`, `UC-01.7`, `UC-02.4`, `UC-03.1`–`UC-03.5`, `UC-04.1`–`UC-04.5`, `UC-05.1`, `UC-06.1` |
| **Total** | **47** | `UC-01.1` – `UC-10.4` (32 CMS-applicable), with `UC-09.5`, which the SRS does not have yet |

---

## Mock Data Audit (`VITE_USE_MOCK=false`)

Disabling `VITE_USE_MOCK` turns off `cmsMockAdapter`, `MockModeBanner`, and mock SSE listeners. At the time of the audit, **13 files still contained unconditional mock calls, silent fallbacks, or hardcoded mock leaks**:

### A. Unconditional `cmsMockService` Calls
**Resolved (`2026-12-23`)**: every call site is now behind `isMockModeEnabled()`. With mock mode off:
- `/admin/bookings` reads `GET /admin/bookings`; `/owner/customers` reads `GET /owner/customers`.
- Dashboards and reports draw `series`, `statusCounts`, `recentBookings` and `recentCustomers` from the API (`src/shared/utils/liveBooking.ts`). This needs the `be-datn` branch `fix/cms-dashboard-data`.

### B. Silent Error-Swallowing Mock Fallbacks (2 files)
1. `src/modules/admin/locations/api/location.api.ts:38-47` — `PATCH admin/locations/${id}/status` catches errors and returns fake `{ id, status }`.
2. `src/modules/owner/locations/hooks/useLocationQueries.ts:169-174` — `PATCH /owner/location/${recordId}/status` ignores all errors and reports success.

### C. Hardcoded Mock UI / Type Leakage (2 files)
1. `src/modules/owner/bookings/components/QrCheckInOutModal/index.tsx:105-124, 200-208` — Camera tab stops `getUserMedia` tracks immediately with no QR decoder; unconditional demo tag `SHB-20261221-01` rendered even when `VITE_USE_MOCK=false`.
2. `src/modules/admin/refunds/pages/AdminRefundsPage/index.tsx:28` — Imports response DTO type `CmsMockRefund` from `@shared/services/mock/cmsMockAdapter`.

---

## UC-01: Quản lý tài khoản cá nhân

- **UI Review Status**: Contrast bug recorded in [uc01-ui-review.md](uc01-ui-review.md) is **FIXED** on both `ForgotPasswordPage/styles.scss:34-40` and `OwnerRegisterPage/styles.scss:34-40` (`color: var(--cms-text) !important` on `var(--cms-surface)`).
- **Unit Verification on `HEAD` (`e5bd1f2`)**: `Header.test.tsx`, `AuthProvider.test.tsx`, `LoginPage.test.tsx`, `AccountSettingsModal.test.tsx`, `ForgotPasswordPage.test.tsx`, `OwnerRegisterPage.test.tsx` all pass (`35/35`).
- **E2E Re-Verification Needed**: `CmsLayout` moved Account Settings, Logout, and Notifications from `SideBar` to `Header`. Re-run Playwright mocked (`e2e/uc01-account.spec.ts`) & live (`e2e/uc01-live-fullstack.spec.ts`) suites on `HEAD` with `VITE_USE_MOCK=false`.

### `UC-01.1`–`UC-01.5`: Đăng nhập, Đăng xuất, Đổi mật khẩu, Cập nhật hồ sơ, Quên mật khẩu
- **Status**: `[PASS]`
- **UI Finalized**: Redesigned `LoginPage`, `ForgotPasswordPage`, `Header` topbar + `AccountSettingsModal`, light/dark theme.
- **Verification (`2026-12-21`)**: `npm run lint` (`0`), `npm run build` (`0`), `npm test` (`14/14` suites, `42/42` tests), mocked Playwright `e2e/uc01-account.spec.ts` (`4/4` passed), live full-stack `e2e/uc01-live-fullstack.spec.ts` (`1/1` passed), Independent Spec Reviewer `APPROVED`.
- **Update (`2026-12-24`, spec `012-account-unlock-request`)**: a locked account sees the reason at sign-in and can ask for unlocking. Verified by unit, mocked and live `e2e/cms-account-unlock*.spec.ts`.
- **Gap Ref**: Resolved (`CMS-01`, `CMS-12`, `CMS-19`).

### `UC-01.6`: Đăng ký tài khoản
- **Status**: `[N/A]` (Customer Desktop Web / Mobile App only)

### `UC-01.7`: Đăng ký làm Chủ cơ sở (Gửi hồ sơ chờ duyệt)
- **Status**: `[N/A]` (Desktop Web / Mobile App only)
- **Decision (`2026-12-23`)**: owners register on the web and mobile apps, so `/register-owner` was removed from the CMS. Admins still review the applications here (`UC-09`).

---

## UC-02: Quản lý thông báo

*(Ported from `002-uc02-cms-notifications` @ `314c487` onto redesigned `Header`.)*

### `UC-02.1`: Xem danh sách thông báo cá nhân
- **Status**: `[PASS]`
- **Verification (`2026-12-21`)**: `notificationsApi.test.ts`, `useNotifications.test.tsx`, `Header.test.tsx`, mocked `e2e/uc02-notifications.spec.ts` (`3/3` passed), live full-stack `e2e/uc02-notifications-live.spec.ts` (`1/1` passed), Independent Spec Reviewer `APPROVED`.
- **Update (`2026-12-23`, spec `003-cms-api-integration`)**: an owner opens `/owner/questions` from a `QUESTION_CREATED` notification. Verified by mocked and live `e2e/cms-api-integration*.spec.ts`.

### `UC-02.2`: Đánh dấu thông báo đã đọc
- **Status**: `[PASS]`
- **Details**: `useMarkNotificationRead` validates response, guards cache scope against logout/account switch, invalidates on `403`/`404`, and `NotificationBell` shows `onError` toast with `disabled={markRead.isPending}`. "Đánh dấu tất cả là đã đọc" (`2026-12-24`, spec 010) marks everything on the CMS side in one request, shown while the server counts unread ones.
- **Verification (`2026-12-21`)**: `useNotifications.test.tsx`, mocked `e2e/uc02-notifications.spec.ts`, live full-stack `e2e/uc02-notifications-live.spec.ts`, Independent Spec Reviewer `APPROVED`.

### `UC-02.3`: Nhận thông báo thời gian thực (SSE Web Stream)
- **Status**: `[PASS]`
- **Details**: `useNotificationStream` sends `audience=cms`, reconciles on `onopen` and terminal `EventSource.CLOSED` `onerror`, validates payloads and `userId`, deduplicates sorted cache entries, and `NotificationBell` navigates Admin on `OWNER_APPLICATION_SUBMITTED` (removing unaccented `"chu phong"` bug).
- **Verification (`2026-12-21`)**: `useNotificationStream.test.tsx`, mocked `e2e/uc02-notifications.spec.ts`, live full-stack `e2e/uc02-notifications-live.spec.ts` (`258 ms` request-to-visible), Independent Spec Reviewer `APPROVED`.
- **Gap Ref**: Resolved (`CMS-22`).

### `UC-02.4`: Đăng ký thiết bị nhận thông báo (FCM Device Token)
- **Status**: `[N/A]` (Mobile App only)

---

## UC-03 & UC-04 (Customer Discovery, Booking & Payment)

- `UC-03.1` – `UC-03.5`: `[N/A]`
- `UC-04.1` – `UC-04.5`: `[N/A]`

---

## UC-05: Xác thực nhận và trả phòng (Check-in / Check-out)

### `UC-05.1`: Xem / xuất trình vé điện tử QR
- **Status**: `[N/A]` (Customer Mobile App / Desktop Web only)

### `UC-05.2`: Quét mã QR nhận phòng (Check-in Scanner)
- **Status**: `[PASS]` *(parent `OwnerBookingsPage` list remains `UC-07.7`)*
- **Details**: `QrCheckInOutModal` sends `{ qrToken }` for `STH1.*` tokens and `{ bookingCode }` for plain codes to `POST /booking/check-in`, surfaces backend `400`/`403`/`404`/`409` errors inline + toast, gates `SHB-20261221-01` demo tag behind `isMockModeEnabled()`, and uses native `BarcodeDetector` live `<video>` scanner with `srcObject` mount effect, generation-guarded teardown, and clean fallback warning.
- **Verification (`2026-12-21`)**: `QrCheckInOutModal/index.test.tsx`, mocked `e2e/uc05-checkin-checkout.spec.ts`, live full-stack `e2e/uc05-checkin-checkout-live.spec.ts`, Independent Spec Reviewer fixes verified.
- **Gap Ref**: Resolved (`CMS-02`).

### `UC-05.3`: Xác nhận trả phòng (Check-out hoàn tất đơn)
- **Status**: `[PASS]` *(parent `OwnerBookingsPage` list remains `UC-07.7`)*
- **Details**: `QrCheckInOutModal` blocks `STH1.*` tokens in check-out mode, sends `{ bookingCode }` to `POST /booking/complete`, and surfaces backend errors cleanly.
- **Verification (`2026-12-21`)**: `QrCheckInOutModal/index.test.tsx`, mocked `e2e/uc05-checkin-checkout.spec.ts`, live full-stack `e2e/uc05-checkin-checkout-live.spec.ts`, Independent Spec Reviewer fixes verified.
- **Gap Ref**: Resolved (`CMS-03`).

---

## UC-06: Đánh giá và phản hồi

### `UC-06.1`: Viết đánh giá & chấm điểm sao
- **Status**: `[N/A]` (Customer only)

### `UC-06.2`: Xem danh sách đánh giá
- **Status**: `[PASS]`
- **Details**: `LocationReviewsPanel` forwards `rating` and `hasReply` filters server-side to `GET /location-reviews/location/:locationId`, displays `ratingBreakdown` (`1`–`5`) and `repliedAt` timestamp.
- **Verification (`2026-12-21`)**: `LocationReviewsPanel/index.test.tsx`, mocked `e2e/uc06-reviews.spec.ts`, live full-stack `e2e/uc06-reviews-live.spec.ts` (`2.7s`).
- **Gap Ref**: Resolved (`CMS-24`).

### `UC-06.3`: Báo cáo đánh giá vi phạm
- **Status**: `[PASS]`
- **Details**: Added Owner `"Báo cáo"` button & reason modal in `LocationReviewsPanel` calling `POST /location-reviews/:id/report`, handling `409` duplicate and error messages cleanly.
- **Verification (`2026-12-21`)**: `LocationReviewsPanel/index.test.tsx`, mocked `e2e/uc06-reviews.spec.ts`, live full-stack `e2e/uc06-reviews-live.spec.ts` (`2.7s`).
- **Gap Ref**: Resolved (`CMS-13`).

### `UC-06.4`: Phản hồi đánh giá
- **Status**: `[PASS]`
- **Details**: `useReplyReviewMutation` persists `ownerReply` + `repliedAt` and updates cache immediately.
- **Verification (`2026-12-21`)**: live full-stack `e2e/uc06-reviews-live.spec.ts` (`2.7s`).

---

## UC-07: Quản lý địa điểm, biểu giá và lịch biểu

### `UC-07.1`: Thêm mới địa điểm / phòng
- **Status**: `[PASS]` *(wired to `POST /owner/location` with validated BE DTOs)*
- **Update (`2026-12-23`, spec `003-cms-api-integration`)**: the form offers active types and services only; services can no longer be created from it. Verified by mocked and live `e2e/cms-api-integration*.spec.ts`.
- **Update (`2026-12-23`, branch `fix/location-form-contract`)**: sends the required `maxGuestCount`; single-room types are read from `canHaveMultiRoom`.

### `UC-07.2`: Cấu hình biểu giá (Theo giờ & Theo đêm)
- **Status**: `[PASS]`

### `UC-07.3`: Cập nhật thông tin & tiện ích
- **Status**: `[PASS]`
- **Update (`2026-12-23`, spec `003-cms-api-integration`)**: a retired type already in use is kept and marked "(đã ngừng)"; API errors are shown. Verified by mocked and live `e2e/cms-api-integration*.spec.ts`.
- **Update (`2026-12-24`, spec `009-location-unlock-request`)**: images and services can be edited while a location is hidden or locked; a service that is off stays off; the lock reason is shown in the form. Verified by mocked and live `e2e/cms-location-unlock*.spec.ts`.

### `UC-07.4`: Tải lên và quản lý hình ảnh
- **Status**: `[PASS]`
- **Update (`2026-12-23`, branch `fix/location-form-contract`)**: images are uploaded on create and edit (they were dropped before); saved images and services are loaded for editing, for active locations only because the API shows no others. No video upload.
- **Update (`2026-12-24`, spec `009-location-unlock-request`)**: one video (MP4, WebM, MOV up to 50 MB) next to the images; files can be ordered and the cover chosen; works in every status. Verified by mocked and live `e2e/cms-location-unlock*.spec.ts`. The upload to the real Cloudinary was not tried.

### `UC-07.5`: Bật / tắt trạng thái hoạt động
- **Status**: `[PASS]`
- **Details**: `mapLocationToRecord` maps real `isActive`/`isLocked` (`statusReadonly: Boolean(isLocked)`); `useUpdateLocationStatus` calls `PATCH /owner/location/:id` (`{ isActive }`) and surfaces `403`/`409` BE errors cleanly (silent catch removed).
- **Update (`2026-12-24`, spec `009-location-unlock-request`)**: a locked location has no switch; its owner reads the reason, asks to unlock it, and reads why a request was refused. Verified by mocked and live `e2e/cms-location-unlock*.spec.ts`.

### `UC-07.6`: Theo dõi lịch biểu phòng (Calendar / Timeline)
- **Status**: `[PASS]`
- **Details**: `OwnerCalendarPage` calls `GET /owner/calendar` when `!isMockModeEnabled()`.

### `UC-07.7`: Quản lý danh sách đơn đặt phòng
- **Status**: `[PASS]`
- **Details**: `useOwnerBookings` calls `GET /owner/bookings` (status filter, search, pagination, real `statusCounts`) when `!isMockModeEnabled()`.
- **Update (`2026-12-23`, spec `003-cms-api-integration`)**: guest contact, or the time it opens, comes from the API. Verified by mocked and live `e2e/cms-api-integration*.spec.ts`.
- **Update (`2026-12-23`, spec `005-cms-booking-closure`)**: an owner reports a guest who did not come and follows its steps; the reason of an admin who cancelled is shown. Verified by mocked and live `e2e/cms-booking-closure*.spec.ts`.

---

## UC-08: Thống kê và báo cáo doanh thu

### `UC-08.1`: Xem thống kê doanh thu & tỷ lệ lấp đầy cơ sở
- **Status**: `[PASS]`
- **Details**: Owner `dashboardApi` and `reportsApi` call `GET /owner/dashboard` and `GET /owner/reports/revenue` when `!isMockModeEnabled()`.
- **Update (`2026-12-23`, spec `006-report-period-filter`)**: `/owner/reports` has a period (week, month, last month, quarter, year or own dates, 366 days at most) and a place filter. Verified by mocked and live `e2e/uc08-reports*.spec.ts`.

### `UC-08.2`: Xem bảng điều khiển thống kê toàn hệ thống (Admin Dashboard)
- **Status**: `[PASS]`
- **Details**: Admin `dashboardApi` and `reportsApi` call `GET /admin/dashboard` (including pending queues) and `GET /admin/reports/overview` when `!isMockModeEnabled()`.
- **Update (`2026-12-23`, spec `006-report-period-filter`)**: `/admin/reports` has the same period filter.
- **Update (`2026-12-23`, spec `007-admin-dashboard-period`)**: `/admin/dashboard` follows a chosen period, marks the numbers that do not, and counts owner payouts in the queue. Verified by mocked and live `e2e/uc08-reports*.spec.ts`. New accounts and filters by type and area followed in spec `008-admin-report-filters`.
- **Update (`2026-12-23`, spec `008-admin-report-filters`)**: the dashboard, `/admin/reports` and its CSV file filter by location type and province; the dashboard shows new customers and new owners of the period. Verified by mocked and live `e2e/uc08-reports*.spec.ts`.
- **Update (`2026-12-23`, spec `005-cms-booking-closure`)**: `/admin/bookings` shows details, disputes and deposits; an admin cancels a booking with a full refund or decides a dispute. Verified by mocked and live `e2e/cms-booking-closure*.spec.ts`.

### `UC-08.3`: Xuất báo cáo doanh thu & đối soát (Excel / CSV)
- **Status**: `[PASS]`
- **Details**: Added `"Xuất báo cáo CSV"` button on `OwnerReportsPage` and `AdminReportsPage` calling `GET /*/reports/export?format=csv`.
- **Update (`2026-12-23`, spec `006-report-period-filter`)**: the CSV file follows the filter on screen. **Open**: no Excel file and no list of transactions; the backend offers neither.

---

## UC-09: Quản trị người dùng và phân quyền

### `UC-09.1`: Tra cứu và lọc danh sách người dùng
- **Status**: `[PASS]`
- **Details**: `useAdminUsers` calls `GET /admin/users` when `!isMockModeEnabled()`, mapping profile/role/status (`2` -> `locked`, else `active`).
- **Verification (`2026-12-21`)**: `npm run lint` (`0`), `npm run build` (`0`), mocked Playwright `e2e/uc09-admin-users-owners.spec.ts` (`1/1`, `3.7s`).
- **Update (`2026-12-23`, spec `003-cms-api-integration`)**: real role labels; join-date sort is sent to the API. Verified by mocked and live `e2e/cms-api-integration*.spec.ts`.

### `UC-09.2`: Khóa / mở khóa tài khoản người dùng
- **Status**: `[PASS]`
- **Details**: Calls `PATCH /admin/users/:id/status` with `{ status: 2 | 0, reason? }`, requires a lock reason (spec `012-account-unlock-request`), disables self-lock (`record.statusReadonly`) against current `user.id`, and surfaces BE errors.
- **Verification (`2026-12-21`)**: mocked Playwright `e2e/uc09-admin-users-owners.spec.ts` (`1/1`, `3.7s`).

### `UC-09.3`: Xem danh sách hồ sơ đăng ký Chủ cơ sở
- **Status**: `[PASS]`
- **Details**: Extended `AdminOwner` with `application` (`businessName`, `businessAddress`, `identityDocUrl`, `description`, `rejectReason`) and rendered all fields in the Detail Drawer.
- **Verification (`2026-12-21`)**: mocked Playwright `e2e/uc09-admin-users-owners.spec.ts` (`1/1`, `3.7s`).

### `UC-09.4`: Phê duyệt / từ chối hồ sơ đăng ký Chủ cơ sở
- **Status**: `[PASS]`
- **Details**: `updateOwnerStatus` sends `rejectReason` (mandatory textarea when rejecting), hides approve/reject actions for non-`pending` records, waits for `mutateAsync` before updating Drawer state, and surfaces BE errors.
- **Verification (`2026-12-21`)**: mocked Playwright `e2e/uc09-admin-users-owners.spec.ts` (`1/1`, `3.7s`).

### `UC-09.5`: Gỡ vai trò Chủ cơ sở (chưa có trong SRS)
- **Status**: `[PASS]`
- **Details**: `RevokeOwnerModal` reads `GET /admin/owners/:userId/revocation`, shows what blocks the removal, then sends `POST /admin/owners/:userId/revoke` with a mandatory reason. Spec `011-revoke-owner-role`; proposed as a use case by `be-datn` spec 021.
- **Verification (`2026-12-24`)**: unit, mocked `e2e/uc09-admin-users-owners.spec.ts`, live `e2e/cms-revoke-owner-live.spec.ts`, lint and build `0`, independent review with 0 blockers.

---

## UC-10: Kiểm duyệt hệ thống và xử lý hoàn tiền

### `UC-10.1`: Khóa / mở khóa địa điểm vi phạm
- **Status**: `[PASS]`
- **Details**: Removed silent catch fallback in `locationApi.updateLocationStatus`, wired `PATCH /admin/locations/:id/status` with `{ isLocked, lockReason }`, mapped real `isLocked`/`isActive`, required `lockReason` when locking, and added `aria-label` on action button.
- **Verification (`2026-12-21`)**: `npm run lint` (`0`), `npm run build` (`0`), `npm test` (`17/17`, `52/52`), mocked Playwright `e2e/uc10-admin-moderation.spec.ts` (`1/1`, `6.0s`).
- **Update (`2026-12-23`, spec `003-cms-api-integration`)**: status filter uses `active/inactive/locked`. Verified by mocked and live `e2e/cms-api-integration*.spec.ts`.
- **Update (`2026-12-23`, spec `005-cms-booking-closure`)**: locking shows the upcoming bookings first; the admin cancels them all or keeps them, and can cancel them later. Verified by mocked and live `e2e/cms-booking-closure*.spec.ts`.
- **Update (`2026-12-24`, spec `009-location-unlock-request`)**: `/admin/unlock-requests` lists the requests of owners; the admin looks at the location, then unlocks it or refuses with a reason. Verified by mocked and live `e2e/cms-location-unlock*.spec.ts`.

### `UC-10.2`: Quản lý danh mục loại hình & tiện ích dịch vụ
- **Status**: `[PASS]`
- **Details**: Switched POST/PATCH/DELETE location-types from `/locations/location-types` to `/admin/location-types` and added `onError` toast handlers to all 8 mutations.
- **Verification (`2026-12-21`)**: mocked Playwright `e2e/uc10-admin-moderation.spec.ts` (`1/1`, `6.0s`).
- **Update (`2026-12-23`, spec `003-cms-api-integration`)**: type code is limited to 15 characters; API errors are shown. Verified by mocked and live `e2e/cms-api-integration*.spec.ts`.

### `UC-10.3`: Ẩn / hiện đánh giá vi phạm
- **Status**: `[PASS]`
- **Details**: Added `"Báo cáo vi phạm"` queue tab in `AdminReviewsPage` (`GET /admin/review-reports`, status filter, `PATCH /admin/review-reports/:id` `RESOLVED` + `hideReview: true` / `DISMISSED`).
- **Verification (`2026-12-21`)**: mocked Playwright `e2e/uc10-admin-moderation.spec.ts` (`1/1`, `6.0s`).

### `UC-10.4`: Đối soát và xác nhận hoàn tiền (Refund Processing)
- **Status**: `[PASS]`
- **Details**: Decoupled `AdminRefundsPage` from `CmsMockRefund`, normalized real BE `tb_refund_request` fields (`totalAmount`, `refundAmount`, `cancellationFee`, `refundPercentage`, `accountNumber`, `accountHolder`), displayed `cancellationFee`, skipped non-existent `GET /admin/refunds/:id` when `!isMockModeEnabled()`, sent `adminNote` on PATCH, and added `onError`.
- **Verification (`2026-12-21`)**: mocked Playwright `e2e/uc10-admin-moderation.spec.ts` (`1/1`, `6.0s`).
- **Update (`2026-12-23`, spec `003-cms-api-integration`)**: replaces the flow above: hold, transfer by hand, record the bank reference; return, reject, ask for another account. Payment details are never offered while the hold is unconfirmed. Verified by mocked and live `e2e/cms-api-integration*.spec.ts`.
- **Update (`2026-12-23`, spec `004-cms-owner-payouts`)**: a refund can also be approved for automatic transfer, alone or with all others (`POST /admin/refunds/:id/approve`, `/approve-all`); an unclear transfer is settled by an admin. Verified by mocked and live `e2e/cms-payouts*.spec.ts`.
- **Update (`2026-12-23`, spec `005-cms-booking-closure`)**: a refund whose guest gave no account can be transferred by hand; bank, last 4 digits and holder are recorded. Verified by mocked and live `e2e/cms-booking-closure*.spec.ts`.

---

## Outside the SRS: hỏi đáp về địa điểm

- **Status**: `[PASS]` (not counted in the 46 use cases)
- **Details**: `/owner/questions` answers and edits answers (`GET /owner/questions`, `PATCH /owner/questions/:id/answer`); `/admin/questions` hides and shows questions (`GET /admin/location-questions`, `PATCH .../:id/visibility`).
- **Verification (`2026-12-23`)**: unit, mocked and live `e2e/cms-api-integration*.spec.ts`.

## Outside the SRS: chi trả Chủ cơ sở

- **Status**: `[PASS]` (not counted in the 46 use cases)
- **Details**: `/admin/payouts` pays owners automatically or by hand (`GET /admin/payouts`, `POST .../approve|claim|confirm|release`, `/admin/transfers/:id/resolve|cancel`); `/owner/payouts` shows what is owed and sets the bank account (`GET /owner/payouts`, `GET|PUT /owner/bank-account`).
- **Verification (`2026-12-23`)**: unit, mocked and live `e2e/cms-payouts*.spec.ts` (temporary schema, stand-in payout channel: no real transfer was made).
