# Use-Case-by-Use-Case Audit — Web CMS (`cms-datn`)

- **Repository**: `CODE/cms-datn`
- **Audit Date**: `2026-12-17`
- **Reference Specs**:
  - `Báo cáo/Tuần 4/Tuan_04_Phan_tich_yeu_cau_SRS.md` (§4, `UC-01.1`–`UC-10.4`)
  - `Báo cáo/Tuần 5/Tuan_05_Thiet_ke_he_thong.md` (§2.1, §3.4, §5.2, §6.2)
- **Gap Index**: `CODE/cms-datn/docs/gap-analysis.md`

## Summary Counts

| Status | Count | Use Cases |
| :--- | :---: | :--- |
| **`PASS`** | **8** | `UC-01.1`, `UC-01.2`, `UC-01.3`, `UC-01.4`, `UC-01.5`, `UC-01.7`, `UC-02.1`, `UC-06.4` |
| **`PARTIAL`** | **11** | `UC-02.2`, `UC-02.3`, `UC-06.2`, `UC-07.1`, `UC-07.2`, `UC-07.3`, `UC-07.4`, `UC-07.6`, `UC-09.3`, `UC-09.4`, `UC-10.3` |
| **`MISMATCH`** | **6** | `UC-07.5`, `UC-07.7`, `UC-08.1`, `UC-08.2`, `UC-09.1`, `UC-10.1` |
| **`MISSING`** | **7** | `UC-05.2`, `UC-05.3`, `UC-06.3`, `UC-08.3`, `UC-09.2`, `UC-10.2`, `UC-10.4` |
| **`N/A`** | **14** | `UC-01.6`, `UC-02.4`, `UC-03.1`–`UC-03.5`, `UC-04.1`–`UC-04.5`, `UC-05.1`, `UC-06.1` |
| **Total** | **46** | `UC-01.1` – `UC-10.4` (32 CMS-applicable) |

---

## UC-01: Quản lý tài khoản cá nhân

- **Branch Verified**: `001-uc01-account-management`
- **Verification Evidence**: `npm run lint` (`0` errors), `npm run build` (`tsc -b && vite build`, `0` errors), `npm test` (`6/6` Vitest suites, `22/22` tests passed), `npm run test:e2e` (`6/6` Playwright mocked E2E specs passed), **Live Full-Stack E2E** (`LIVE_E2E=1` `e2e/uc01-live-fullstack.spec.ts`: `1/1` Playwright suite passed hitting live `be-datn:8089` + MySQL `datn:3306`), Independent Spec Reviewer (`0` blockers).

### `UC-01.1`: Đăng nhập
- **Status**: `[PASS]`
- **Main Flow**: `LoginPage`, `AuthProvider.signIn` (`POST /auth/sign-in` always injecting `audience: "cms"`), normalized `GET /users/me`, `ProtectedRoute` isolating `/admin/*` vs `/owner/*`, and `axiosClient` single-flight 401 refresh (`POST /auth/refresh-token`) + reactive `accessToken` for `NotificationStream`. Non-CMS roles (`Customer`) are rejected on `/login` with immediate `clearAuthToken()`.
- **Alt/Exception Flows**: `2a`, `3a`, `5a` (refresh expiry clears tokens, `queryClient.clear()`, closes SSE, redirects `/login`) — **PASS**.
- **Test Evidence**: `src/modules/auth/providers/AuthProvider.test.tsx`, `src/modules/auth/pages/LoginPage/LoginPage.test.tsx`, `e2e/uc01-account.spec.ts`.
- **Gap Ref**: Resolved (`CMS-01`, `CMS-19`).

### `UC-01.2`: Đăng xuất
- **Status**: `[PASS]`
- **Main Flow**: `AuthProvider.signOut` awaits `POST /auth/logout` (`{ refreshToken }` + Bearer token) and runs guaranteed `finally` cleanup (`clearAuthToken()`, `setAccessToken(null)`, `setUser(null)`, `queryClient.clear()`, SSE teardown) from `SideBar`, `Header`, and `UnauthorizedPage`, then navigates to `/login`.
- **Alt/Exception Flows**: `3a` (resilient cleanup on expired/401 logout), `4a` — **PASS**.
- **Test Evidence**: `src/modules/auth/providers/AuthProvider.test.tsx`, `e2e/uc01-account.spec.ts`.
- **Gap Ref**: Resolved (`CMS-01`).

### `UC-01.3`: Đổi mật khẩu
- **Status**: `[PASS]`
- **Main Flow**: `AccountSettingsModal` ("Đổi mật khẩu" tab) validates `PASSWORD_REGEX` (`6..255`, >= 1 letter & >= 1 digit) + `confirmPassword` match, calls `POST /users/me/change-password`, resets form on `200`, and displays backend error `Alert` on `400`.
- **Alt/Exception Flows**: `3a`, `4a` — **PASS**.
- **Test Evidence**: `src/modules/auth/components/AccountSettingsModal/AccountSettingsModal.test.tsx`, `e2e/uc01-account.spec.ts`.
- **Gap Ref**: Resolved (`CMS-12`).

### `UC-01.4`: Cập nhật hồ sơ cá nhân
- **Status**: `[PASS]`
- **Main Flow**: `CmsLayout` mounts `AccountSettingsModal` triggered from both expanded and collapsed `SideBar` states; prefills `User.profile` (`fullName`, `phoneNumber`, `avatarUrl`, read-only email, zero `bio`), uploads avatars via `POST /upload/signature` + Cloudinary (`uploadImageWithSignature`), guards no-op submits (`"Không có thông tin nào thay đổi."`), saves via `PATCH /users/me`, and syncs `AuthProvider` + `["auth", "current-user"]` cache immediately.
- **Alt/Exception Flows**: `3a`, `3b` — **PASS**.
- **Test Evidence**: `src/modules/auth/components/AccountSettingsModal/AccountSettingsModal.test.tsx`, `src/shared/components/SideBar/SideBar.test.tsx`, `e2e/uc01-account.spec.ts`.
- **Gap Ref**: Resolved (`CMS-12`).

### `UC-01.5`: Quên mật khẩu
- **Status**: `[PASS]`
- **Main Flow**: Public-only route `/forgot-password` (`ForgotPasswordPage`) linked from `LoginPage` executes 3-step recovery (`POST /otp/send` `RESET` -> `POST /otp/verify` `RESET` with 60s `useOtpCooldown` -> `POST /auth/reset-password`), Back actions on Steps 2–3, and return link to `/login`.
- **Alt/Exception Flows**: `2a` (`404`), `3a` (invalid/expired OTP & resend) — **PASS**.
- **Test Evidence**: `src/modules/auth/pages/ForgotPasswordPage/ForgotPasswordPage.test.tsx`, `e2e/uc01-account.spec.ts`.
- **Gap Ref**: Resolved (`CMS-12`).

### `UC-01.6`: Đăng ký tài khoản
- **Status**: `[N/A]` (Customer Desktop Web / Mobile App only)

### `UC-01.7`: Đăng ký làm Chủ cơ sở (Gửi hồ sơ chờ duyệt)
- **Status**: `[PASS]`
- **Main Flow**: Public-only route `/register-owner` (`OwnerRegisterPage`) linked from `LoginPage` validates account + business fields (`businessName`, `businessAddress`, optional `identityDocUrl` URL & `description`), executes `OWN` Email OTP (`POST /otp/send` -> `POST /otp/verify` with 60s cooldown), submits `POST /auth/owner-register` with `verificationToken`, and displays pending Admin approval confirmation (`applicationId`).
- **Alt/Exception Flows**: `1a` (`409` conflict / missing required fields), `3a` (OTP error preserves form draft) — **PASS**.
- **Test Evidence**: `src/modules/auth/pages/OwnerRegisterPage/OwnerRegisterPage.test.tsx`, `e2e/uc01-account.spec.ts`.
- **Gap Ref**: Resolved (`CMS-21`).

---

## UC-02: Quản lý thông báo

### `UC-02.1`: Xem danh sách thông báo cá nhân
- **Status**: `[PASS]`
- **Main Flow**: `SideBar` + `useNotifications` (`GET /notifications/me`) renders unread badge count, list, timestamps, and unread styling.
- **Alt/Exception Flows**: `2a` (empty): **PASS** (`<Empty description="Chưa có thông báo." />`).
- **Gap Ref**: `NONE`

### `UC-02.2`: Đánh dấu thông báo đã đọc
- **Status**: `[PARTIAL]`
- **Main Flow**: `SideBar.handleNotificationClick` triggers `useMarkNotificationRead` (`PATCH /notifications/:id/read`) and invalidates cache.
- **Alt/Exception Flows**: `2a` (not found/owned): **FAIL** — `useMarkNotificationRead` lacks `onError` feedback.
- **Gap Ref**: `NEW`

### `UC-02.3`: Nhận thông báo thời gian thực (SSE Web Stream)
- **Status**: `[PARTIAL]`
- **Main Flow**:
  - **Works**: `NotificationStream` (`EventSource` on `/notifications/stream/:userId`) prepends incoming notifications.
  - **Fails**: `AppProviders.tsx:30` doesn't re-subscribe after token rotation; `SideBar.tsx:83` matches unaccented `"chu phong"` instead of Vietnamese accented text.
- **Alt/Exception Flows**: `3a` (reconnect resync): **FAIL** (no `onerror` fallback refetch).
- **Gap Ref**: `CMS-22`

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
- **Status**: `[MISSING]`
- **Main Flow**: No QR scanner library, route, UI, or `POST /booking/check-in` integration exists (neither Camera/Webcam nor manual booking code fallback).
- **Alt/Exception Flows**: `3a`, `3b` — **MISSING**.
- **Gap Ref**: `CMS-02`

### `UC-05.3`: Xác nhận trả phòng (Check-out hoàn tất đơn)
- **Status**: `[MISSING]`
- **Main Flow**: `bookingColumns.tsx` only has `onView`; no Check-out confirmation modal or `POST /booking/complete` integration exists.
- **Alt/Exception Flows**: `3a` — **MISSING**.
- **Gap Ref**: `CMS-03`

---

## UC-06: Đánh giá và phản hồi

### `UC-06.1`: Viết đánh giá & chấm điểm sao
- **Status**: `[N/A]` (Customer only)

### `UC-06.2`: Xem danh sách đánh giá
- **Status**: `[PARTIAL]`
- **Main Flow**:
  - **Works**: `OwnerReviewsPage`, `AdminReviewsPage`, `LocationReviewsPanel` (`GET /location-reviews/location/:locationId`) render rating, comments, and replies.
  - **Fails**: Location selector caps at `limit: 50`, filters are client-side on current page only, and star distribution breakdown + `repliedAt` are missing.
- **Alt/Exception Flows**: `3a` (empty): **PASS**.
- **Gap Ref**: `CMS-24`, `NEW`

### `UC-06.3`: Báo cáo đánh giá vi phạm
- **Status**: `[MISSING]`
- **Main Flow**: `reviewApi` lacks `POST /location-reviews/:id/report`, and Owner review rows lack a report action/modal.
- **Alt/Exception Flows**: `1a`, `3a` — **MISSING**.
- **Gap Ref**: `CMS-13`

### `UC-06.4`: Phản hồi đánh giá
- **Status**: `[PASS]`
- **Main Flow**: `LocationReviewsPanel` (`mode="owner"`) + `useReplyReviewMutation` (`PATCH /location-reviews/:id/reply`) validates and submits owner replies cleanly.
- **Alt/Exception Flows**: `2a` (required + `maxLength={2000}`): **PASS**; `3a` (unauthorized): **PASS** (shows generic error toast on rejection).
- **Gap Ref**: `NONE`

---

## UC-07: Quản lý địa điểm, biểu giá và lịch biểu

### `UC-07.1`: Thêm mới địa điểm / phòng
- **Status**: `[PARTIAL]`
- **Main Flow**:
  - **Works**: 3-step `CreateLocationModal` + Leaflet `LocationMap` + `POST /owner/location`.
  - **Fails**: `useCreateLocation` ignores `request.mediaFiles` (no images uploaded); `CreateLocationBasicStep` omits `maxGuestCount`.
- **Alt/Exception Flows**: `2a`, `5a`: **PASS**.
- **Gap Ref**: `CMS-06`, `NEW`

### `UC-07.2`: Cấu hình biểu giá (Theo giờ & Theo đêm)
- **Status**: `[PARTIAL]`
- **Main Flow**:
  - **Works**: Supports flat `price`, `hourlyPrice`, `nightlyPrice`, `minHours`, `bufferMinutes`.
  - **Fails**: Missing rental-mode toggle and flexible `HOUR`/`NIGHT`/`PKG` rules (`dayType`, `durationHours`, `startHour`, `endHour`).
- **Alt/Exception Flows**: `3a` (`<= 0` price check): **FAIL** (`min={0}` allowed without conditional mode validation).
- **Gap Ref**: `CMS-14`, `NEW`

### `UC-07.3`: Cập nhật thông tin & tiện ích
- **Status**: `[PARTIAL]`
- **Main Flow**:
  - **Works**: `EditLocationModal` updates basic info & pricing via `PATCH /owner/location/:id`.
  - **Fails**: Omits services/tiện ích, `quantity`, `maxGuestCount`, `locationTypeId`, map address/coordinates, and media.
- **Alt/Exception Flows**: `4a`: **PARTIAL** (generic error toast); `4b` (reduce `quantity` conflict): **FAIL**.
- **Gap Ref**: `CMS-14`, `NEW`

### `UC-07.4`: Tải lên và quản lý hình ảnh
- **Status**: `[PARTIAL]`
- **Main Flow**:
  - **Works**: `Upload.Dragger` (`maxCount={8}`) & client image validation; `createUploadSignature` defined.
  - **Fails**: Upload never executes on submit; no video upload, `displayOrder`, cover selection, or edit-mode media management.
- **Alt/Exception Flows**: `2a`: **PASS**; `3a` (upload failure retry): **FAIL**.
- **Gap Ref**: `CMS-06`

### `UC-07.5`: Bật / tắt trạng thái hoạt động
- **Status**: `[MISMATCH]`
- **Main Flow**: `mapLocationToRecord` hardcodes `status: "active"` and `useUpdateLocationStatus` is a mock stub making zero HTTP calls.
- **Alt/Exception Flows**: `3a` (Admin-locked guard): **FAIL**.
- **Gap Ref**: `CMS-07`

### `UC-07.6`: Theo dõi lịch biểu phòng (Calendar / Timeline)
- **Status**: `[PARTIAL]`
- **Main Flow**:
  - **Works**: `OwnerCalendarPage` renders monthly AntD `<Calendar>` with `HOURLY`/`NIGHTLY` filter and day drawer.
  - **Fails**: Queries `cmsMockService` instead of `GET /owner/calendar`; lacks location selector, Timeline grid, and SSE auto-refresh.
- **Alt/Exception Flows**: `3a`: **PARTIAL** (drawer empty state works, cells lack availability counts).
- **Gap Ref**: `CMS-05`

### `UC-07.7`: Quản lý danh sách đơn đặt phòng
- **Status**: `[MISMATCH]`
- **Main Flow**: `useOwnerBookings` (and `useOwnerCustomers`) query `cmsMockService` instead of `GET /owner/bookings`, filter mock lowercase statuses, lack location/date filters, and stub `onView` with `message.info(...)`.
- **Alt/Exception Flows**: `3a`: **PARTIAL** (missing clear-all-filters button).
- **Gap Ref**: `CMS-04`

---

## UC-08: Thống kê và báo cáo doanh thu

### `UC-08.1`: Xem thống kê doanh thu & tỷ lệ lấp đầy cơ sở
- **Status**: `[MISMATCH]`
- **Main Flow**: Owner dashboard & reports query `cmsMockService` instead of `GET /owner/dashboard` and `GET /owner/reports/revenue`; lack location & period filters.
- **Alt/Exception Flows**: `3a`: **PARTIAL** (empty chart states exist on mock data).
- **Gap Ref**: `CMS-08`, `CMS-15`

### `UC-08.2`: Xem bảng điều khiển thống kê toàn hệ thống (Admin Dashboard)
- **Status**: `[MISMATCH]`
- **Main Flow**: Admin dashboard & reports query `cmsMockService` instead of `GET /admin/dashboard` and `GET /admin/reports/overview`; lack period/type/region filters and pending queues summary. *(AdminBookings also uses mock service — `CMS-23`.)*
- **Alt/Exception Flows**: `3a`: **PARTIAL**.
- **Gap Ref**: `CMS-08`, `CMS-15`, `CMS-23`

### `UC-08.3`: Xuất báo cáo doanh thu & đối soát (Excel / CSV)
- **Status**: `[MISSING]`
- **Main Flow**: No export button, format selector, or `GET /*/reports/export` integration in Owner or Admin reports.
- **Alt/Exception Flows**: `3a` — **MISSING**.
- **Gap Ref**: `CMS-15`

---

## UC-09: Quản trị người dùng và phân quyền

### `UC-09.1`: Tra cứu và lọc danh sách người dùng
- **Status**: `[MISMATCH]`
- **Main Flow**: `useAdminUsers` queries `cmsMockService` instead of `GET /admin/users`; lacks role filter and action column.
- **Alt/Exception Flows**: `3a`: **PARTIAL**.
- **Gap Ref**: `CMS-09`

### `UC-09.2`: Khóa / mở khóa tài khoản người dùng
- **Status**: `[MISSING]`
- **Main Flow**: No lock/unlock action, reason modal, self-lock check, or `PATCH /admin/users/:id/status` call in `src/modules/admin/users/`.
- **Alt/Exception Flows**: `3a` — **MISSING**.
- **Gap Ref**: `CMS-09`

### `UC-09.3`: Xem danh sách hồ sơ đăng ký Chủ cơ sở
- **Status**: `[PARTIAL]`
- **Main Flow**:
  - **Works**: `AdminOwnersPage` (`GET /admin/owners`) supports search, status filter, sort, pagination.
  - **Fails**: Missing business profile & `identityDocUrl` fields; `onViewProfile` is a `message.info` stub.
- **Alt/Exception Flows**: `3a`: **PASS**.
- **Gap Ref**: `CMS-16`

### `UC-09.4`: Phê duyệt / từ chối hồ sơ đăng ký Chủ cơ sở
- **Status**: `[PARTIAL]`
- **Main Flow**:
  - **Works**: Calls `PATCH /admin/owners/:userId/status`.
  - **Fails**: Inline `<Select>` submits immediately without confirmation modal or `rejectReason`; non-pending rows aren't locked.
- **Alt/Exception Flows**: `2a` (reject without reason), `3a` (concurrent update): **FAIL**.
- **Gap Ref**: `CMS-16`, `NEW`

---

## UC-10: Kiểm duyệt hệ thống và xử lý hoàn tiền

### `UC-10.1`: Khóa / mở khóa địa điểm vi phạm
- **Status**: `[MISMATCH]`
- **Main Flow**: `AdminLocationsPage` lists `GET /admin/locations`, **but** `updateLocationStatus` swallows errors into fake success, ignores `isLocked`/`isActive`, omits `"locked"` filter, and lacks confirmation + lock reason.
- **Alt/Exception Flows**: `4a`: **FAIL**.
- **Gap Ref**: `CMS-10`

### `UC-10.2`: Quản lý danh mục loại hình & tiện ích dịch vụ
- **Status**: `[MISSING]`
- **Main Flow**: No Admin route, menu item, or CRUD pages for `tb_location_type` or `tb_service`.
- **Alt/Exception Flows**: `2a`, `3a` — **MISSING**.
- **Gap Ref**: `CMS-17`

### `UC-10.3`: Ẩn / hiện đánh giá vi phạm
- **Status**: `[PARTIAL]`
- **Main Flow**:
  - **Works**: `AdminReviewsPage` toggles `isHidden` via `PATCH /location-reviews/:id/visibility`.
  - **Fails**: Missing reported-reviews queue (`tb_review_report`), reporter/reason display, `RESOLVED`/`DISMISSED` resolution, and toggle confirmation.
- **Alt/Exception Flows**: `3a`: **PARTIAL** (generic error toast, no refetch).
- **Gap Ref**: `CMS-18`, `CMS-24`, `NEW`

### `UC-10.4`: Đối soát và xác nhận hoàn tiền (Refund Processing)
- **Status**: `[MISSING]`
- **Main Flow**: No `/admin/refunds` route, menu item, or `GET/PATCH /admin/refunds` module.
- **Alt/Exception Flows**: `2a` — **MISSING**.
- **Gap Ref**: `CMS-11`
