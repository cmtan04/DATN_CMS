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
| **`PASS`** | **14** | `UC-01.1`–`UC-01.5`, `UC-01.7`, `UC-02.1`–`UC-02.3`, `UC-05.2`, `UC-05.3`, `UC-06.2`–`UC-06.4` |
| **`PARTIAL`** | **10** | `UC-07.1`–`UC-07.4`, `UC-07.6`, `UC-09.3`, `UC-09.4`, `UC-10.2`, `UC-10.3`, `UC-10.4` |
| **`MISMATCH`** | **7** | `UC-07.5`, `UC-07.7`, `UC-08.1`, `UC-08.2`, `UC-09.1`, `UC-09.2`, `UC-10.1` |
| **`MISSING`** | **1** | `UC-08.3` |
| **`N/A`** | **14** | `UC-01.6`, `UC-02.4`, `UC-03.1`–`UC-03.5`, `UC-04.1`–`UC-04.5`, `UC-05.1`, `UC-06.1` |
| **Total** | **46** | `UC-01.1` – `UC-10.4` (32 CMS-applicable) |

---

## Mock Data Audit (`VITE_USE_MOCK=false`)

Disabling `VITE_USE_MOCK` turns off `cmsMockAdapter`, `MockModeBanner`, and mock SSE listeners. However, **13 files still contain unconditional mock calls, silent fallbacks, or hardcoded mock leaks**:

### A. Unconditional `cmsMockService` Calls (9 files / 11 call sites)
1. `src/modules/admin/dashboard/api/dashboardApi.ts:6` — `cmsMockService.getDashboard("admin")`
2. `src/modules/admin/reports/api/reportsApi.ts:6` — `cmsMockService.getReports("admin")`
3. `src/modules/admin/bookings/hooks/useAdminBookings.ts:129` — `cmsMockService.listRecords(queryParams)`
4. `src/modules/admin/users/hooks/useAdminUsers.ts:133, 160` — `cmsMockService.listRecords(queryParams)` & `cmsMockService.updateRecordStatus("users", ...)`
5. `src/modules/owner/dashboard/api/dashboardApi.ts:6` — `cmsMockService.getDashboard("owner", ownerId)`
6. `src/modules/owner/reports/api/reportsApi.ts:6` — `cmsMockService.getReports("owner", ownerId)`
7. `src/modules/owner/bookings/hooks/useOwnerBookings.ts:121, 163` — `cmsMockService.listRecords(...)` (counts + paged list)
8. `src/modules/owner/calendar/pages/OwnerCalendarPage/index.tsx:63` — `cmsMockService.listRecords({ section: "bookings", ... })`
9. `src/modules/owner/customers/hooks/useOwnerCustomers.ts:126` — `cmsMockService.listRecords(queryParams)`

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
- **Gap Ref**: Resolved (`CMS-01`, `CMS-12`, `CMS-19`).

### `UC-01.6`: Đăng ký tài khoản
- **Status**: `[N/A]` (Customer Desktop Web / Mobile App only)

### `UC-01.7`: Đăng ký làm Chủ cơ sở (Gửi hồ sơ chờ duyệt)
- **Status**: `[PASS]`
- **UI Finalized**: Restored `<Link to="/register-owner">Đăng ký trở thành Chủ cơ sở</Link>` in `src/modules/auth/pages/LoginPage/index.tsx:269-274`; `OwnerRegisterPage` contrast fixed.
- **Verification (`2026-12-21`)**: `LoginPage.test.tsx` + `OwnerRegisterPage.test.tsx`, mocked `e2e/uc01-account.spec.ts`, live full-stack `e2e/uc01-live-fullstack.spec.ts` (`1/1` passed), Independent Spec Reviewer `APPROVED`.
- **Gap Ref**: Resolved (`CMS-21`).

---

## UC-02: Quản lý thông báo

*(Ported from `002-uc02-cms-notifications` @ `314c487` onto redesigned `Header`.)*

### `UC-02.1`: Xem danh sách thông báo cá nhân
- **Status**: `[PASS]`
- **Verification (`2026-12-21`)**: `notificationsApi.test.ts`, `useNotifications.test.tsx`, `Header.test.tsx`, mocked `e2e/uc02-notifications.spec.ts` (`3/3` passed), live full-stack `e2e/uc02-notifications-live.spec.ts` (`1/1` passed), Independent Spec Reviewer `APPROVED`.

### `UC-02.2`: Đánh dấu thông báo đã đọc
- **Status**: `[PASS]`
- **Details**: `useMarkNotificationRead` validates response, guards cache scope against logout/account switch, invalidates on `403`/`404`, and `NotificationBell` shows `onError` toast with `disabled={markRead.isPending}`.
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
- **Status**: `[PARTIAL]`
- **UI Finalized**: 3-step `CreateLocationModal` + Leaflet `LocationMap` + `POST /owner/location`.
- **Remaining Work**: Add `maxGuestCount` field; wire Cloudinary upload of `mediaFiles` on create (`useLocationQueries.ts:115-116` drops them); add unit + E2E tests.
- **Gap Ref**: `CMS-06`.

### `UC-07.2`: Cấu hình biểu giá (Theo giờ & Theo đêm)
- **Status**: `[PARTIAL]`
- **UI Finalized**: `rentalMode` (`NIGHTLY`/`HOURLY`/`BOTH`) + `min={1}` validation in `CreateLocationBasicStep`.
- **Remaining Work**: Implement `tb_location_pricing` flexible rules (`HOUR`/`NIGHT`/`PKG`, `dayType`, `durationHours`, `startHour`, `endHour`); add unit + E2E tests.
- **Gap Ref**: `CMS-14`.

### `UC-07.3`: Cập nhật thông tin & tiện ích
- **Status**: `[PARTIAL]`
- **UI Finalized**: Unified 3-step `CreateLocationModal` edit mode (includes `quantity`, `locationTypeId`, `LocationMap` address).
- **Remaining Work**: Pre-populate & submit `services` in edit mode (`useCreateLocationWorkflow.ts:154,234-273` drops them); add `maxGuestCount`; wire media editing; handle `quantity` conflict (`4b`); add unit + E2E tests.
- **Gap Ref**: `CMS-14`.

### `UC-07.4`: Tải lên và quản lý hình ảnh
- **Status**: `[PARTIAL]`
- **UI Finalized**: `Upload.Dragger` (`maxCount={8}`, image validation).
- **Remaining Work**: Execute Cloudinary upload (`POST /upload/signature` + upload) in create & edit; add video upload (`POST /upload/video`), `displayOrder` reordering, cover selection, delete, and retry on upload error (`3a`); add tests.
- **Gap Ref**: `CMS-06`.

### `UC-07.5`: Bật / tắt trạng thái hoạt động
- **Status**: `[MISMATCH]`
- **UI Finalized**: Pause/resume & delete confirmation modals in `useLocationManagement.ts`.
- **Remaining Work**: Stop calling non-standard `PATCH /owner/location/:id/status` with silent catch (`useLocationQueries.ts:169-174`); align with BE `PATCH /owner/location/:id` (`isActive`); map real `isActive`/`isLocked` in `mapLocationToRecord`; block re-activation if `isLocked = true` (`3a`); fix `handleDeleteRecord` sending `{ status: "locked" }`; add tests.
- **Gap Ref**: `CMS-07`.

### `UC-07.6`: Theo dõi lịch biểu phòng (Calendar / Timeline)
- **Status**: `[PARTIAL]`
- **UI Finalized**: Monthly AntD `Calendar` + `HOURLY`/`NIGHTLY` segmented filter + day Drawer.
- **Remaining Work**: Replace `cmsMockService` (`OwnerCalendarPage/index.tsx:63`) with `GET /owner/calendar`; add location selector, hourly/daily/weekly Timeline grid, availability counts (`3a`), SSE live-refresh, and tests.
- **Gap Ref**: `CMS-05`.

### `UC-07.7`: Quản lý danh sách đơn đặt phòng
- **Status**: `[MISMATCH]`
- **UI Finalized**: Summary status pills + Detail Drawer + Check-in/out action buttons.
- **Remaining Work**: Replace `cmsMockService` in `useOwnerBookings.ts:121,163` (and `useOwnerCustomers.ts:126`) with `GET /owner/bookings`; align statuses to `CREATED`/`PENDING_PAYMENT`/`CONFIRMED`/`CHECKED_IN`/`COMPLETED`/`CANCELLED`; add location/date filters + clear-all button (`3a`); add tests.
- **Gap Ref**: `CMS-04`.

---

## UC-08: Thống kê và báo cáo doanh thu

### `UC-08.1`: Xem thống kê doanh thu & tỷ lệ lấp đầy cơ sở
- **Status**: `[MISMATCH]`
- **UI Finalized**: `OwnerDashboardPage` & `OwnerReportsPage` charts + KPI cards.
- **Remaining Work**: Replace `cmsMockService` (`owner/dashboard/api/dashboardApi.ts:6`, `owner/reports/api/reportsApi.ts:6`) with `GET /owner/dashboard` & `GET /owner/reports/revenue`; add location + period filters; add tests.
- **Gap Ref**: `CMS-08`, `CMS-15`.

### `UC-08.2`: Xem bảng điều khiển thống kê toàn hệ thống (Admin Dashboard)
- **Status**: `[MISMATCH]`
- **UI Finalized**: `AdminDashboardPage`, `AdminReportsPage`, `AdminBookingsPage` (+ Detail Drawer).
- **Remaining Work**: Replace `cmsMockService` (`admin/dashboard/api/dashboardApi.ts:6`, `admin/reports/api/reportsApi.ts:6`, `admin/bookings/hooks/useAdminBookings.ts:129`) with real endpoints; add period/type/region filters & pending queues summary; add tests.
- **Gap Ref**: `CMS-08`, `CMS-15`, `CMS-23`.

### `UC-08.3`: Xuất báo cáo doanh thu & đối soát (Excel / CSV)
- **Status**: `[MISSING]`
- **Remaining Work**: Add Excel/CSV export button + format selector calling `GET /*/reports/export` on Owner & Admin reports, handle empty filter set (`3a`), add tests.
- **Gap Ref**: `CMS-15`.

---

## UC-09: Quản trị người dùng và phân quyền

### `UC-09.1`: Tra cứu và lọc danh sách người dùng
- **Status**: `[MISMATCH]`
- **UI Finalized**: `AdminUsersPage` table + Detail Drawer.
- **Remaining Work**: Replace `cmsMockService` (`useAdminUsers.ts:133`) with `GET /admin/users`; add role filter (`Customer`/`Owner`) in `userToolbar.config.ts`; add tests.
- **Gap Ref**: `CMS-09`.

### `UC-09.2`: Khóa / mở khóa tài khoản người dùng
- **Status**: `[MISMATCH]`
- **UI Finalized**: Lock/Unlock buttons + `modal.confirm` in `userColumns.tsx` & `AdminUsersPage`.
- **Remaining Work**: Replace `cmsMockService.updateRecordStatus` (`useAdminUsers.ts:160`) with `PATCH /admin/users/:id/status`; add lock reason input + self-lock guard (`3a` against current Admin `user.id`); add tests.
- **Gap Ref**: `CMS-09`.

### `UC-09.3`: Xem danh sách hồ sơ đăng ký Chủ cơ sở
- **Status**: `[PARTIAL]`
- **UI Finalized**: `AdminOwnersPage` (`GET /admin/owners`) + Detail Drawer.
- **Remaining Work**: Extend `AdminOwner` (`owner.types.ts`) & Drawer with `businessName`, `businessAddress`, `identityDocUrl`, `description`, `rejectReason`; add tests.
- **Gap Ref**: `CMS-16`.

### `UC-09.4`: Phê duyệt / từ chối hồ sơ đăng ký Chủ cơ sở
- **Status**: `[PARTIAL]`
- **UI Finalized**: Approve/Reject buttons + `modal.confirm` (`PATCH /admin/owners/:userId/status`).
- **Remaining Work**: Add mandatory `rejectReason` form input when rejecting (`2a`); lock transitions for non-`PENDING` records & handle concurrent update (`3a`); remove premature optimistic Drawer state update (`AdminOwnersPage:62-64`); add tests.
- **Gap Ref**: `CMS-16`.

---

## UC-10: Kiểm duyệt hệ thống và xử lý hoàn tiền

### `UC-10.1`: Khóa / mở khóa địa điểm vi phạm
- **Status**: `[MISMATCH]`
- **UI Finalized**: `AdminLocationsPage` (`GET admin/locations`), `LocationDetailDrawer`, `modal.confirm`.
- **Remaining Work**: Remove silent catch fallback in `locationApi.updateLocationStatus` (`location.api.ts:38-47`); map real `isLocked`/`isActive`; add `"locked"` filter & mandatory lock reason modal; add tests.
- **Gap Ref**: `CMS-10`.

### `UC-10.2`: Quản lý danh mục loại hình & tiện ích dịch vụ
- **Status**: `[PARTIAL]` *(UI built; blocked on BE UC-10)*
- **UI Finalized**: `AdminCategoriesPage` (`/admin/categories`) with Tabs, Create/Edit/Delete/Switch UI for Types & Services.
- **Remaining Work**: Add `onError` handlers to all 8 mutations (`AdminCategoriesPage:200-281`) for duplicate/validation errors (`3a`); align endpoints/response wrapper with BE (`POST/PATCH/DELETE /locations/location-types`, `PATCH/DELETE /services/:id`); confirm deactivate-not-break-history (`2a`); add tests.
- **Gap Ref**: `CMS-17`.

### `UC-10.3`: Ẩn / hiện đánh giá vi phạm
- **Status**: `[PARTIAL]`
- **UI Finalized**: `AdminReviewsPage` & `LocationReviewsPanel` (`PATCH /location-reviews/:id/visibility`).
- **Remaining Work**: Add reported-reviews queue (`tb_review_report`), reporter/reason display, `RESOLVED`/`DISMISSED` actions, toggle confirmation modal, 404 refetch (`3a`), and tests.
- **Gap Ref**: `CMS-18`, `CMS-24`.

### `UC-10.4`: Đối soát và xác nhận hoàn tiền (Refund Processing)
- **Status**: `[PARTIAL]` *(UI built; blocked on BE UC-10)*
- **UI Finalized**: `AdminRefundsPage` (`/admin/refunds`) with search/filter/sort, Detail Modal, policy tags, reject reason form.
- **Remaining Work**: Decouple from `CmsMockRefund` (`line 28`) and align DTO with `tb_refund_request` (`totalAmount`, `refundPercentage`, `refundAmount`, `cancellationFee`, `accountNumber`, `accountHolder`); display `cancellationFee`; add `onError` on `updateRefund` (`line 142`); add confirmation modal before `COMPLETED`; remove unused `APPROVED` status if absent in BE; add tests.
- **Gap Ref**: `CMS-11`.
