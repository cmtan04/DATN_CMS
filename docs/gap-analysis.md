# Gap Analysis — Web CMS (`cms-datn`)

- **Repository**: `CODE/cms-datn`
- **Analysis Date**: `2026-12-16`
- **Reference Specs**:
  - `Báo cáo/Tuần 4/Tuan_04_Phan_tich_yeu_cau_SRS.md` (SRS)
  - `Báo cáo/Tuần 5/Tuan_05_Thiet_ke_he_thong.md` (System Design)
- **Constitution**: `.specify/memory/constitution.md` (`v1.0.0`)

## Summary

| Priority | `[MISSING]` | `[PARTIAL]` | `[MISMATCH]` | Total |
| :--- | :---: | :---: | :---: | :---: |
| **P0** | 3 | 4 | 4 | **11** |
| **P1** | 4 | 5 | 0 | **9** |
| **P2** | 1 | 2 | 2 | **5** |
| **Total** | **8** | **11** | **6** | **25** |

## Verified Implemented Baseline

- **Routing & Role Guards**: `AppRouter` (`src/app/router/AppRouter.tsx`) and `ProtectedRoute` (`src/app/router/ProtectedRoute.tsx`) strictly separate `/admin/*` (`allowedRoles: ["admin"]`) and `/owner/*` (`allowedRoles: ["owner"]`). `getUserRoleName` (`src/modules/auth/utils/role.ts`) returns `null` for `CUSTOMER_USER_ROLE = 2`, redirecting Customer accounts to `/unauthorized` (`UnauthorizedPage`).
- **Sign-In, Bootstrap & Token Refresh Happy Path**: `authApi.signIn` (`POST /auth/sign-in`), `authApi.getCurrentUser` (`GET /users/me`), `AuthProvider` bootstrap (`src/modules/auth/providers/AuthProvider.tsx`), and `axiosClient` 401 refresh queue (`POST /auth/refresh-token` in `src/shared/services/axiosClient.ts`) are implemented.
- **Notifications Read/List/SSE Base**: `notificationsApi.listCurrentUserNotifications` (`GET /notifications/me`), `notificationsApi.markRead` (`PATCH /notifications/:id/read`), `useNotificationStream` (`EventSource` on `/notifications/stream/:userId`), and `SideBar` unread badge + popover (`src/shared/components/SideBar/index.tsx`) are implemented.
- **Owner Location List, Creation Form & Leaflet Map Picker**: `OwnerLocationsPage` (`GET /owner/location`, `POST /owner/location`, `PATCH /owner/location/:id`, `GET /locations/location-types`, `GET /services`, `POST /services`), `LocationMap` (`src/modules/owner/locations/components/CreateLocationModal/components/LocationMap/index.tsx`), and `useLocationPicker` (Leaflet + LocationIQ/Goong geocoding) are implemented.
- **Owner Review Reply & Admin Review Visibility Toggle**: `reviewApi.getLocationReviews` (`GET /location-reviews/location/:locationId`), `reviewApi.replyReview` (`PATCH /location-reviews/:id/reply`), `reviewApi.updateReviewVisibility` (`PATCH /location-reviews/:id/visibility`), and `LocationReviewsPanel` (`src/modules/reviews/components/LocationReviewsPanel/index.tsx`) are implemented.
- **Admin Owners List & Status Endpoint Integration**: `ownerApi.listOwners` (`GET /admin/owners`) and `ownerApi.updateOwnerStatus` (`PATCH /admin/owners/:userId/status`) are connected in `src/modules/admin/owners/`.
- **Admin Locations List & Detail Drawer**: `locationApi.getAllLocations` (`GET /admin/locations`) and `LocationDetailDrawer` are connected in `AdminLocationsPage`.

---

## P0 (Blocker / Security / Core Flow)

### 1. CMS-01: Missing `aud = "cms"` Auth Scope, `POST /auth/logout` Revocation, and Customer Token Cleanup
- **Status**: `[PARTIAL]`
- **Spec Ref**: `UC-01.1`, `UC-01.2`, `FR-1.2`, `NFR-03`, Tuần 5 §3.4 & §5.2, Constitution II
- **Code Evidence**:
  - `src/modules/auth/types/index.ts` (`LoginRequest`) and `authApi.signIn` (`src/modules/auth/api/auth.api.ts`) send `{ email, password }` to `/auth/sign-in` without specifying `aud: "cms"` scope.
  - `AuthProvider.signOut` (`src/modules/auth/providers/AuthProvider.tsx:98-104`) only clears local tokens and query cache — it never calls `POST /auth/logout` to blacklist `jti`.
  - `LoginPage.handleSubmit` (`src/modules/auth/pages/LoginPage/index.tsx:55-59`) redirects a non-CMS user (`!roleName`, e.g., Customer) to `/unauthorized` without calling `signOut()` / `clearAuthToken()`, leaving tokens persisted in `localStorage`.
- **Required Action**: Send CMS audience scope on sign-in, invoke `POST /auth/logout` on sign-out, and purge tokens immediately when an unauthorized role attempts CMS login.

### 2. CMS-02: QR Check-in Scanner (Camera/Webcam & Manual Booking Code Fallback) Not Implemented
- **Status**: `[MISSING]`
- **Spec Ref**: `UC-05.2`, `FR-5.2`, Tuần 5 §2.1, §3.3, §5.2 (`POST /booking/check-in`), §6.2, Constitution III
- **Code Evidence**: No QR scanner library exists in `package.json`, and no route, menu entry, modal, or API call to `POST /booking/check-in` exists in `src/modules/owner/bookings/`, `src/app/router/AppRouter.tsx`, or `src/shared/constants/menuConfig.tsx`.
- **Required Action**: Implement Camera/Webcam QR Check-in scanner + manual booking code fallback calling `POST /booking/check-in` with validation feedback.

### 3. CMS-03: Check-out Confirmation Workflow Not Implemented
- **Status**: `[MISSING]`
- **Spec Ref**: `UC-05.3`, `FR-5.2`, Tuần 5 §3.3, §5.2 (`POST /booking/complete`), Constitution III
- **Code Evidence**:
  - `src/modules/owner/bookings/config/bookingColumns.tsx` (`getBookingColumns`) only defines an `onView` eye icon button.
  - `src/modules/owner/bookings/hooks/useOwnerBookings.ts` has no Check-out mutation, confirmation dialog, or call to `POST /booking/complete`.
- **Required Action**: Add Check-out action button + confirmation modal for `CHECKED_IN` bookings calling `POST /booking/complete`.

### 4. CMS-04: Owner Bookings & Customers Backed by `cmsMockService` Instead of Real API; No Booking Detail View
- **Status**: `[MISMATCH]`
- **Spec Ref**: `UC-07.7`, Tuần 5 §5.2 (`GET /owner/bookings`)
- **Code Evidence**:
  - `useOwnerBookings` (`src/modules/owner/bookings/hooks/useOwnerBookings.ts:136`) calls `cmsMockService.listRecords(queryParams)` instead of `GET /owner/bookings`.
  - `onView` (`line 156`) only shows `message.info(...)` instead of a detail modal/drawer; `bookingToolbarConfig` (`src/modules/owner/bookings/config/bookingToolbar.config.ts:9-15`) filters by lowercase mock statuses instead of `CREATED`, `PENDING_PAYMENT`, `CONFIRMED`, `CHECKED_IN`, `COMPLETED`, `CANCELLED`.
  - `useOwnerCustomers` (`src/modules/owner/customers/hooks/useOwnerCustomers.ts:126`) also reads from `cmsMockService`.
- **Required Action**: Replace `cmsMockService` with real `GET /owner/bookings` integration, align lifecycle statuses, and build a booking detail drawer/modal.

### 5. CMS-05: Owner Calendar / Timeline Uses `cmsMockService`, Lacks `GET /owner/calendar`, Timeline Grid, Location Selector, and SSE Updates
- **Status**: `[PARTIAL]`
- **Spec Ref**: `UC-07.6`, `FR-7.3`, Tuần 5 §2.1, §5.2 (`GET /owner/calendar`), §6.1, Constitution III
- **Code Evidence**: `OwnerCalendarPage` (`src/modules/owner/calendar/pages/OwnerCalendarPage/index.tsx:60-73`) calls `cmsMockService.listRecords({ section: "bookings", ... })` instead of `GET /owner/calendar`, renders only a monthly AntD `Calendar` without a location selector or hourly/daily/weekly Timeline resource grid, and lacks SSE live-refresh.
- **Required Action**: Connect `GET /owner/calendar`, add location selector and hourly/daily Timeline view, and subscribe to SSE booking/slot updates.

### 6. CMS-06: Cloudinary Image Upload Silently Dropped on Location Creation; Video & Edit-Mode Media Management Missing
- **Status**: `[PARTIAL]`
- **Spec Ref**: `UC-07.1`, `UC-07.4`, `FR-7.1`, Tuần 5 §5.2 (`POST /upload/image`, `POST /upload/video`, `POST /upload/signature`)
- **Code Evidence**:
  - `locationsApi.createUploadSignature` (`src/modules/owner/locations/api/location.api.ts:45-65`) exists and `mapCreateLocationFormToRequest` (`src/modules/owner/locations/utils/createLocationRequest.ts:51-56`) extracts `mediaFiles`, **but `useCreateLocation` (`src/modules/owner/locations/hooks/useLocationQueries.ts:110-112`) ignores `request.mediaFiles` and calls `createLocation(request.payload)` without uploading to Cloudinary**.
  - `CreateLocationMediaServicesStep` (`lines 86`) restricts `accept="image/jpeg,image/png,image/webp"` (no video upload or `displayOrder` controls); `EditLocationModal` has no media management at all.
- **Required Action**: Wire Cloudinary image/video uploads (`displayOrder` included) into location create and edit workflows.

### 7. CMS-07: Owner Location Status Toggle & Delete Are Mock No-Ops; Real `isActive`/`isLocked` State Ignored
- **Status**: `[MISMATCH]`
- **Spec Ref**: `UC-07.5`, `FR-7.2`, Tuần 5 §4.2 (`tb_location.isActive`, `isLocked`), §5.2 (`PATCH /owner/location/:id`)
- **Code Evidence**:
  - `useUpdateLocationStatus` (`src/modules/owner/locations/hooks/useLocationQueries.ts:153-167`) is a mock stub making no HTTP request; `mapLocationToRecord` (`lines 44, 55`) hardcodes `status: "active" as const` and `statusReadonly: true`.
  - `useLocationManagement.handleDeleteRecord` (`src/modules/owner/locations/hooks/useLocationManagement.ts:171-178`) invokes the mock stub, and no guard handles Admin-locked (`isLocked = true`) locations.
- **Required Action**: Map `isActive` and `isLocked` from backend responses, call `PATCH /owner/location/:id` for real pause/resume toggles, and block re-activation if `isLocked`.

### 8. CMS-08: Owner & Admin Dashboards and Reports Backed by `cmsMockService` Instead of Real Backend APIs
- **Status**: `[MISMATCH]`
- **Spec Ref**: `UC-08.1`, `UC-08.2`, `FR-8.1`, Tuần 5 §5.2 (`GET /owner/dashboard`, `GET /owner/reports/revenue`, `GET /admin/dashboard`, `GET /admin/reports/overview`)
- **Code Evidence**:
  - `src/modules/owner/dashboard/api/dashboardApi.ts:6` calls `cmsMockService.getDashboard("owner", ownerId)`.
  - `src/modules/owner/reports/api/reportsApi.ts:6` calls `cmsMockService.getReports("owner", ownerId)`.
  - `src/modules/admin/dashboard/api/dashboardApi.ts:6` calls `cmsMockService.getDashboard("admin")`.
  - `src/modules/admin/reports/api/reportsApi.ts:6` calls `cmsMockService.getReports("admin")`.
- **Required Action**: Replace all 4 `cmsMockService` calls with real REST API endpoints (`GET /owner/dashboard`, `GET /owner/reports/revenue`, `GET /admin/dashboard`, `GET /admin/reports/overview`).

### 9. CMS-09: Admin Users Management Uses `cmsMockService` and Lacks Role Filter & Lock/Unlock Action
- **Status**: `[PARTIAL]`
- **Spec Ref**: `UC-09.1`, `UC-09.2`, `FR-9.1`, Tuần 5 §5.2 (`GET /admin/users`, `PATCH /admin/users/:id/status`), Constitution III
- **Code Evidence**:
  - `useAdminUsers` (`src/modules/admin/users/hooks/useAdminUsers.ts:125`) calls `cmsMockService.listRecords({ section: "users", ... })` instead of `GET /admin/users`.
  - `userToolbarConfig` omits a role filter (`Customer` / `Owner`); `getUserColumns` (`src/modules/admin/users/config/userColumns.tsx`) has no action column for lock/unlock (`PATCH /admin/users/:id/status`), lock reason modal, or self-lock guard.
- **Required Action**: Integrate `GET /admin/users` and `PATCH /admin/users/:id/status`, add role filter, confirmation + reason modal, and prevent locking own Admin account.

### 10. CMS-10: Admin Location Moderation Has Silent Mock Fallback, Status Mismatch (`isLocked`), and No Confirmation/Reason
- **Status**: `[MISMATCH]`
- **Spec Ref**: `UC-10.1`, `FR-10.1`, Tuần 5 §4.2 (`tb_location.isLocked`), §5.2 (`GET /admin/locations`, `PATCH /admin/locations/:id/status`), Constitution III
- **Code Evidence**:
  - `locationApi.updateLocationStatus` (`src/modules/admin/locations/api/location.api.ts:32-48`) wraps `PATCH admin/locations/${id}/status` in a `try/catch` that swallows errors and returns fake success `{ id, status }`.
  - `useAdminLocations.handleToggleStatus` (`src/modules/admin/locations/hooks/useAdminLocations.ts:147-156`) toggles `"active"`/`"hidden"` without confirmation or lock reason, and `mapLocationToRecord` (`useAdminLocationQueries.ts:53`) ignores `isLocked`/`isActive`.
- **Required Action**: Remove silent error-swallowing fallback, map `isLocked`/`isActive` accurately, and add confirmation modal with mandatory lock reason.

### 11. CMS-11: Admin Refund Processing Queue & Disbursement Confirmation Missing
- **Status**: `[MISSING]`
- **Spec Ref**: `UC-10.4`, `FR-10.3`, Tuần 5 §4.2 (`tb_refund_request`), §5.2 (`GET /admin/refunds`, `PATCH /admin/refunds/:id`), §6.2, Constitution III
- **Code Evidence**: No `/admin/refunds` route in `AppRouter.tsx`, no entry in `menuConfig.tsx` / `role.ts`, and no refunds module under `src/modules/admin/` (only mock fixtures exist).
- **Required Action**: Build `/admin/refunds` page showing bank reconciliation details (`bankName`, `accountNumber`, `accountHolder`, `refundPercentage`, `refundAmount`, `cancellationFee`) with confirmation modal for `COMPLETED` / `REJECTED` actions.

---

## P1 (Required UC / Screen / Flow)

### 12. CMS-12: CMS User Profile, Change Password, and OTP Forgot/Reset Password Missing
- **Status**: `[MISSING]`
- **Spec Ref**: `UC-01.3`, `UC-01.4`, `UC-01.5`, `FR-1.3`, Tuần 5 §5.2
- **Code Evidence**: `LoginPage` (`src/modules/auth/pages/LoginPage/index.tsx:245-254`) shows a static `message.info(...)` on `"Quên mật khẩu?"`; `SideBar` and `AppRouter` have no Profile edit (`PATCH /users/me`) or Change Password (`POST /users/me/change-password`) screen/modal.
- **Required Action**: Add OTP forgot/reset password flow on CMS login and Profile / Change Password settings for Owner & Admin.

### 13. CMS-13: Owner Report Violating Review Not Implemented
- **Status**: `[MISSING]`
- **Spec Ref**: `UC-06.3`, `FR-6.3`, Tuần 5 §4.2 (`tb_review_report`), §5.2 (`POST /location-reviews/:id/report`)
- **Code Evidence**: `reviewApi` (`src/modules/reviews/api/review.api.ts`) lacks `reportReview`, and `LocationReviewsPanel` (`src/modules/reviews/components/LocationReviewsPanel/index.tsx:200-209`) only renders Reply in `mode="owner"`.
- **Required Action**: Add "Báo cáo vi phạm" action and reason modal in Owner reviews panel calling `POST /location-reviews/:id/report`.

### 14. CMS-14: Flexible Pricing Rules (`HOUR`/`NIGHT`/`PKG` with `dayType`/`duration`) & Incomplete `EditLocationModal`
- **Status**: `[PARTIAL]`
- **Spec Ref**: `UC-07.2`, `UC-07.3`, `FR-7.2`, Tuần 5 §4.2 (`tb_location_pricing`)
- **Code Evidence**: `CreateLocationBasicStep` and `EditLocationModal` only support flat `price`, `hourlyPrice`, `nightlyPrice`, `minHours`, `bufferMinutes` — missing `HOUR`/`NIGHT`/`PKG` pricing rules (`dayType`, `durationHours`, `startHour`, `endHour`). `EditLocationModal` also omits `quantity`, `locationTypeId`, map address/coordinates (`LocationMap`), and services editing.
- **Required Action**: Add pricing rule CRUD for `HOUR`/`NIGHT`/`PKG` and complete `EditLocationModal` fields (capacity, type, coordinates, services, media).

### 15. CMS-15: Owner & Admin Reports Missing Period/Entity Filters and Excel/CSV Export
- **Status**: `[MISSING]`
- **Spec Ref**: `UC-08.1`, `UC-08.2`, `UC-08.3`, `FR-8.2`, Tuần 5 §5.2 (`GET /*/reports/export`), §6.2
- **Code Evidence**: `OwnerReportsPage` and `AdminReportsPage` lack date range/period, location, or region/type filters, and neither page has an Export Excel/CSV button calling `GET /*/reports/export`.
- **Required Action**: Add period/location/type filters and Excel/CSV export triggers on both Owner and Admin report pages.

### 16. CMS-16: Admin Owner Application Approval Missing Application Detail View, Rejection Reason, and Confirmation Prompt
- **Status**: `[PARTIAL]`
- **Spec Ref**: `UC-09.3`, `UC-09.4`, `FR-9.2`, Tuần 5 §4.2 (`tb_owner_application`), Constitution III
- **Code Evidence**: `AdminOwner` (`src/modules/admin/owners/types/owner.types.ts`) lacks `businessName`, `businessAddress`, `identityDocUrl`, `description`, `rejectReason`; `onViewProfile` (`useAdminOwnerManagement.ts:143-144`) is a `message.info` stub; `getOwnerColumns` (`ownerColumns.tsx:107-117`) mutates status immediately via inline `<Select>` without confirmation or mandatory rejection reason.
- **Required Action**: Add application detail drawer (displaying `identityDocUrl` and business info), confirmation modal, mandatory rejection reason input, and lock transitions for non-`PENDING` records.

### 17. CMS-17: Admin Location Types & Services Catalog CRUD Management Missing
- **Status**: `[MISSING]`
- **Spec Ref**: `UC-10.2`, `FR-10.1`, Tuần 5 §4.2 (`tb_location_type`, `tb_service`), §5.2
- **Code Evidence**: No Admin route, menu item, or page exists in `AppRouter.tsx`, `menuConfig.tsx`, or `src/modules/admin/` to manage `tb_location_type` or `tb_service`.
- **Required Action**: Build Admin catalog management pages for space types (`code`, `name`, `typeUnit`, `canHaveMultiRoom`, `isActive`) and services (`name`, `icon`, `isActive`).

### 18. CMS-18: Admin Review Moderation Lacks Reported Reviews Queue & Report Resolution (`PENDING`/`RESOLVED`/`DISMISSED`)
- **Status**: `[PARTIAL]`
- **Spec Ref**: `UC-10.3`, `FR-10.2`, Tuần 5 §4.2 (`tb_review_report`), Constitution III
- **Code Evidence**: `AdminReviewsPage` and `LocationReviewsPanel` (`mode="admin"`) only toggle `isHidden` per location without confirmation; no reported-reviews queue, report reason/reporter display, or `RESOLVED`/`DISMISSED` actions exist.
- **Required Action**: Add reported-reviews queue and resolution actions (`RESOLVED` + hide review / `DISMISSED`) with confirmation dialogs.

### 19. CMS-19: Axios 401 Refresh Failure Does Not Reset `AuthProvider` State or Redirect to `/login`
- **Status**: `[PARTIAL]`
- **Spec Ref**: `UC-01.1` (Alt 5a), `FR-1.2`, Constitution II
- **Code Evidence**: `src/shared/services/axiosClient.ts:67-71, 113-116` removes tokens from `localStorage` on refresh failure without resetting `AuthProvider` React state or redirecting to `/login`.
- **Required Action**: Dispatch session-expired/logout callback to clear `AuthProvider` state and redirect to `/login` when refresh fails.

### 20. CMS-20: Playwright E2E Coverage Limited to Two Login Smoke Tests
- **Status**: `[PARTIAL]`
- **Spec Ref**: Constitution V, Tuần 5 §7.2 (`EXP-05`)
- **Code Evidence**: `e2e/smoke.spec.ts` (30 lines) only checks `/` -> `/login` redirect and empty form validation; zero E2E coverage exists for role isolation, Owner flows, or Admin flows.
- **Required Action**: Add Playwright E2E specs covering CMS role isolation, QR check-in/out, location/pricing management, and admin approvals/moderation/refunds.

---

## P2 (Secondary / Polish / Dead Code)

### 21. CMS-21: Direct Partner / Owner Registration Flow Missing on Web CMS
- **Status**: `[MISSING]`
- **Spec Ref**: `UC-01.7`, `FR-1.4`, Tuần 4 §4.1 `UC-01.7`
- **Code Evidence**: `AppRouter.tsx` and `LoginPage` provide no public partner/owner registration route with Email OTP verification.
- **Required Action**: Add partner registration flow (or explicit cross-link to portal registration) if direct CMS sign-up is retained.

### 22. CMS-22: Notification SSE Reactivity on Token Refresh, Error Resync, and Navigation String Bug
- **Status**: `[PARTIAL]`
- **Spec Ref**: `UC-02.3` (Alt 3a), `FR-2.2`
- **Code Evidence**:
  - `AppProviders.tsx:30` passes `getAccessToken()` on render without re-subscribing after token rotation.
  - `useNotificationStream` (`src/modules/notifications/hooks/useNotificationStream.ts`) has no `onerror` resync against `GET /notifications/me`.
  - `SideBar.handleNotificationClick` (`src/shared/components/SideBar/index.tsx:83`) checks `text.toLowerCase().includes("chu phong")` (unaccented), failing on accented Vietnamese strings.
- **Required Action**: Re-subscribe SSE on token update, add `onerror` fallback refetch, and fix notification click routing matchers.

### 23. CMS-23: Admin Bookings Page Uses `cmsMockService` and Lacks Booking Detail Modal/Drawer
- **Status**: `[MISMATCH]`
- **Spec Ref**: Tuần 5 §5.2
- **Code Evidence**: `useAdminBookings` (`src/modules/admin/bookings/hooks/useAdminBookings.ts:127, 147`) queries `cmsMockService` and stubs `onView` with `message.info(...)`.
- **Required Action**: Wire Admin bookings view to real backend data and implement booking detail drawer.

### 24. CMS-24: Reviews Panel Caps Location Dropdown at 50 Items and Filters Client-Side Only
- **Status**: `[PARTIAL]`
- **Spec Ref**: `UC-06.2`, `UC-10.3`
- **Code Evidence**: `AdminReviewsPage.tsx:12` and `OwnerReviewsPage.tsx:12` hardcode `limit: 50`; `LocationReviewsPanel` (`lines 74-88`) filters `ratingFilter`/`replyFilter` client-side on the current page while pagination `total` remains unfiltered.
- **Required Action**: Support searchable/paginated location selection and server-side review filtering.

### 25. CMS-25: Unused Legacy `Header` Component with Unaccented Vietnamese Copy
- **Status**: `[MISMATCH]`
- **Spec Ref**: Constitution V
- **Code Evidence**: `src/shared/components/Header/index.tsx` is exported in `src/shared/components/index.ts` but never rendered in `CmsLayout`, and contains unaccented strings (`"Dang xuat khoi CMS?"`).
- **Required Action**: Remove unused `Header` component and its barrel export.
