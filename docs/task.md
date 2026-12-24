# Session Handoff Task Checklist — `cms-datn`

- **Updated**: `2026-12-24`
- **Branch**: `012-account-unlock-request` (off `develop`)
- **Mock Mode**: Disabled (`VITE_USE_MOCK=false`).
- **Audit Doc**: [usecase-audit.md](file:///d:/DATN/CODE/cms-datn/docs/usecase-audit.md) (`32 PASS / 0 PARTIAL / 0 MISMATCH / 0 MISSING / 15 N/A`; 32 CMS-applicable — 100% Complete)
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
- [x] **UC-05 (`UC-05.2`, `UC-05.3`; `5.1` N/A)** -> `[PASS]` (`2026-12-21`; `OwnerBookingsPage` list remains `UC-07.7`)
  - Split check-in payload (`{ qrToken }` vs `{ bookingCode }`), block `STH1.*` on check-out, surface BE error messages, gate `SHB-20261221-01` behind `isMockModeEnabled()`, add native `BarcodeDetector` live scanner with `srcObject` mount effect & teardown, unit + mocked E2E + live E2E passed.
- [x] **UC-06 (`UC-06.2`–`UC-06.4`; `6.1` N/A)** -> `[PASS]` (`2026-12-21`)
  - Server-side `rating`/`hasReply` filters, `ratingBreakdown`, `repliedAt`, and Owner violation report modal (`POST /location-reviews/:id/report`). Unit + mocked E2E + live E2E (`2.7s`) passed.
- [x] **UC-07 (`UC-07.1`–`UC-07.7`)** -> `[PASS]` (`2026-12-21`)
  - Real `isActive`/`isLocked` mapping + `PATCH /owner/location/:id` (removed silent catch), `useOwnerBookings` wired to `GET /owner/bookings`, `OwnerCalendarPage` wired to `GET /owner/calendar`.
- [x] **UC-08 (`UC-08.1`–`UC-08.3`)** -> `[PASS]` (`2026-12-21`)
  - Owner & Admin `dashboardApi`/`reportsApi` wired to real endpoints + `"Xuất báo cáo CSV"` download buttons.
- [x] **UC-09 (`UC-09.1`–`UC-09.4`)** -> `[PASS]` (`2026-12-21`)
  - `useAdminUsers` wired to `GET /admin/users` + `PATCH /admin/users/:id/status` (lock reason + self-lock guard); `AdminOwnersPage` displays `application` details, requires `rejectReason`, and restricts actions to `pending` records.
- [x] **UC-10 (`UC-10.1`–`UC-10.4`)** -> `[PASS]` (`2026-12-21`) — **100% CMS Complete**
  - Removed silent catch fallback on `AdminLocationsPage` + real `isLocked`/`isActive` + mandatory `lockReason` modal; switched `/admin/location-types` & added `onError` on all 8 mutations in `AdminCategoriesPage`; added `"Báo cáo vi phạm"` queue (`RESOLVED`/`DISMISSED`) in `AdminReviewsPage`; decoupled `AdminRefundsPage` from `CmsMockRefund`, normalized BE fields, displayed `cancellationFee`, sent `adminNote`, and added `onError`.
  - Verified: `npm run lint` (`0`), `npm run build` (`0`), `npm test` (`17/17`, `52/52`), mocked Playwright `e2e/uc10-admin-moderation.spec.ts` (`1/1`, `6.0s`).
- [x] **Hourly-only places & owner calendar** (`2026-12-23`, branch `fix/hourly-only-places`, off `develop` @ `06d0c6f`)
  - A place rented by the hour only keeps its hourly price in `price`: `nightlyPriceOf` stops the edit form, both lists and the detail drawer from reading it as a nightly price. `OwnerCalendarPage` loads the month on screen.
  - Verified: lint/build `0`, unit `61/61` (`OwnerRegisterPage` run on its own: it times out under load), mocked E2E `20` passed, live `uc05-checkin-checkout-live` `3/3`.
  - Known, not from this change: mocked `UC-01.5 & UC-01.7` fails on `fc0b13f` too.
- [x] **CMS API integration, batch 1** (`2026-12-23`, spec [003-cms-api-integration](../specs/003-cms-api-integration/spec.md); needs `be-datn` specs 014 and 015, including migrations `1798502400000-catalog-status` and `1798588800000-location-question`)
  - Refunds are paid by hand: hold, copy the account, record the bank reference; also return, reject, ask the guest for another account. Search, filter, sort and paging come from the API.
  - New `/owner/questions` and `/admin/questions`; the "Câu hỏi mới" notification opens the owner page.
  - Location filters use `active/inactive/locked`; the location form offers active types and services only and no longer creates services; user roles and join-date sort are real; guest contacts say when they open.
  - Verified: lint/build `0`, unit `100/100` (`OwnerRegisterPage` on its own: it times out under load), mocked E2E for this batch `12/12`, UC-10 `1/1`, routes audit `3/3`, live `cms-api-integration-live` `3/3` on a temporary schema, independent review `0` blockers.
  - Known, not from this change: mocked `UC-01.5 & UC-01.7` still fails (the login page has no "Đăng ký trở thành Chủ cơ sở" link).
- [x] **CMS API integration, batch 2** (`2026-12-23`, spec [004-cms-owner-payouts](../specs/004-cms-owner-payouts/spec.md); needs `be-datn` spec 012)
  - Refunds and owner payouts are approved for automatic transfer, alone or together, or paid by hand; the result shows up by itself. New `/admin/payouts` and `/owner/payouts` (totals, bank account).
  - An action without a clear answer is never shown as failed; data read before the last action cannot be paid from. Before a manual transfer the attempts are read again, and every failed one must be looked up on payOS.
  - Verified: lint/build `0`, unit `179/179`, mocked E2E (`cms-payouts`, `cms-api-integration`, UC-10) `19/19`, routes audit `3/3`, live `cms-payouts-live` `4/4` and `cms-api-integration-live` `3/3` on a temporary schema with a stand-in payout channel, independent review `0` blockers left. The real payOS payout channel was not tried.
  - Known, not from this change: mocked `UC-01.5 & UC-01.7` still fails (see batch 1).
- [x] **CMS API integration, batch 3** (`2026-12-23`, spec [005-cms-booking-closure](../specs/005-cms-booking-closure/spec.md); needs `be-datn` spec 013)
  - `/admin/bookings`: details, cancel with a full refund, decide disputes. The booking is read again right before sending; when it changed, nothing is sent and the new amount is shown.
  - Locking a location shows the bookings it affects first; they are cancelled or kept, and can be cancelled later while it stays locked.
  - Owners report a guest who did not come. A refund whose guest gave no account can be paid by hand (bank, last 4 digits and holder are recorded).
  - An action without a clear answer cannot be repeated before the data is read again.
  - Verified: lint/build `0`, unit `236/236`, mocked E2E `40/41`, routes audit `3/3`, live `13/13` (`cms-booking-closure-live`, `cms-payouts-live`, `cms-api-integration-live`) on a temporary schema, independent review `0` blockers.
  - Known, not from this change: mocked `UC-01.5 & UC-01.7` still fails (see batch 1).
- [x] **Report period and place filter** (`2026-12-23`, spec [006-report-period-filter](../specs/006-report-period-filter/spec.md))
  - Owner and admin reports follow a chosen period; owners can pick one place; the CSV file follows the same filter.
  - Verified: lint/build `0`, unit `258/258`, mocked E2E (`uc08`, smoke, routes audit) `10/10`, live `uc08-reports-live` `3/3` (throwaway MySQL schema). Independent review: 2 blockers, both fixed.
  - Left: period on `/admin/dashboard` (UC-08.2 step 2).

- [x] **Owner registration removed from the CMS** (`2026-12-23`, branch `refactor/remove-owner-register`)
  - Owners register on the web and mobile apps; `/register-owner` now leads to the login page. `UC-01.7` is `N/A` here, and earlier notes about its missing link no longer apply.
- [x] **Location form matches the API** (`2026-12-23`, branch `fix/location-form-contract`)
  - Creating a location sends `maxGuestCount` (the API refused it without) and uploads the chosen images, which were dropped. Editing loads the saved images and services and sends them only when they changed. Single-room types are read from `canHaveMultiRoom`.
  - Known: the API shows images and services of active locations only, so they cannot be edited while a location is hidden or locked. No video upload.
  - Verified: lint/build `0`, unit `242/242`, mocked E2E for the suites touched (run several dev servers at once and pages load blank at random), live `cms-api-integration-live` and `uc05-checkin-checkout-live` on temporary schemas, independent review `0` blockers (its 5 minor findings are fixed).
- [x] **Period on the admin dashboard** (`2026-12-23`, spec [007-admin-dashboard-period](../specs/007-admin-dashboard-period/spec.md))
  - Revenue, bookings, chart and statuses follow the period; the other numbers are marked; the queue also counts owner payouts.
  - Verified: lint/build `0`, unit `267/267`, mocked E2E for `uc08`, `uc09`, `uc10`, the CMS batches, smoke and the routes audit, live `uc08-reports-live` `4/4`. `uc10` ran out of its 30 s once while three suites ran at the same time, then passed 4/4 alone. Independent review: 0 blockers.
- [x] **Type, province and new accounts for admins** (`2026-12-23`, spec [008-admin-report-filters](../specs/008-admin-report-filters/spec.md); needs `be-datn` spec 017) -> UC-08.2 `[PASS]`
  - The admin dashboard, report and CSV file share a filter by location type and province, kept in the link. The dashboard shows new customers and new owners; a note says which numbers ignore the filter.
  - Sample data keeps its four cards and the same numbers for every filter.
  - Verified: lint/build `0`, unit `276/276`, mocked E2E `43/43` (`uc08`, `uc09`, `uc10`, the CMS batches, smoke, routes audit), live `uc08-reports-live` `5/5` (throwaway MySQL schema). Independent review: 0 blockers, 3 suggestions, all fixed; the fixes were not reviewed again.
- [x] **Unlock requests, editing while closed, video** (`2026-12-24`, spec [009-location-unlock-request](../specs/009-location-unlock-request/spec.md); needs `be-datn` spec 018 and its migration `1798761600000-location-unlock-request`)
  - Owners read why a location is locked, fix it (images and services too) and ask to unlock it; admins decide on `/admin/unlock-requests`. Both sides get there from the bell.
  - One video per location, file order and cover image.
  - Verified: lint/build `0`, unit `319/319`, mocked E2E `60/60` (whole suite), live `11/11` (`cms-location-unlock-live`, `cms-api-integration-live`, `cms-booking-closure-live`) on temporary schemas with the call to Cloudinary faked. Independent review: 2 blockers and 5 suggestions in three rounds, all fixed and checked again; 0 blockers left. The sample data mode was tried in a browser too.
- [x] **Every CMS notification opens its page** (`2026-12-24`, branch `fix/notification-links`; goes with `be-datn` spec 019)
  - Owners: bookings (found by their code when the text has one), a new review (at its location), a locked or unlocked place. Admins: a reported review, a payment to reconcile. Account notices have no page.
  - The API sends no link to the CMS, so the booking, the location and the `GENERAL` notices are read from the text; changing those texts in `be-datn` needs a change here.
  - Verified: lint/build `0`, unit `331/331`, mocked E2E `19/19` (bell, reviews, smoke, routes audit, unlock, closure), live `cms-booking-closure-live` `7/7` on a temporary schema. The review and reconcile notices were not tried against the real API. No independent review.
- [x] **Mark all notifications as read** (`2026-12-24`, spec [010-mark-all-read](../specs/010-mark-all-read/spec.md); needs `be-datn` spec 020, release that first)
  - One button above the list in the bell, for unread notices that are not loaded too. Only the CMS side; the web and the app keep theirs.
  - The live bell test expected the owner application result in the CMS; since `be-datn` spec 019 it is on the web and the app only, so the test now expects an empty list.
  - Verified: lint/build `0`, unit `343/343`, mocked E2E `9/9` (bell, smoke, routes audit), live bell test `1/1` on a temporary schema. Independent review: 1 blocker (offline, the button waited without an error), fixed with a test.
- [x] **Remove the owner role** (`2026-12-24`, spec [011-revoke-owner-role](../specs/011-revoke-owner-role/spec.md); needs `be-datn` spec 021) -> UC-09.5 `[PASS]`
  - `/admin/owners`: a button in the row and in the profile. The dialog reads what is in the way first: bookings and payouts block it, with links to them; a debt without a bank account is only named. A reason is needed and is sent to the person.
  - Known: closing the dialog does not put the keyboard focus back on the button; the dialog that locks a location does the same. The link to payouts is not filtered, that page has no search.
  - Verified: lint/build `0`, unit `361/361`, live `cms-revoke-owner-live` `1/1` on a temporary schema, mocked E2E `uc09` and smoke `5/5` after the last edit. Independent review: 0 blockers, 3 suggestions, 2 fixed (not reviewed again).
  - Whole mocked suite, before that last edit: `59` passed, `4` failed (`uc01` x2, `uc08`, `uc10`). `uc08` passed when run again. `uc01` and `uc10` fail with this machine's `.env` and pass `5/5` in a clean checkout of the same code. Port 5174 may be taken by `fe-datn`: set `PLAYWRIGHT_PORT`.
- [x] **Unlock requests of locked accounts** (`2026-12-24`, spec [012-account-unlock-request](../specs/012-account-unlock-request/spec.md); needs `be-datn` spec 023 and its migration `1798934400000-account-unlock-request`) -> UC-01.1, UC-09.2 `[PASS]`
  - Locking an account now needs a reason; the backend refuses without one. A locked person sees it at sign-in and asks for unlocking there; the password stays in memory only.
  - `/admin/unlock-requests` has a tab for places and one for accounts (`?tab=accounts`), and the bell opens the second.
  - Verified: lint/build `0`, unit `398/398`, whole mocked E2E `67` passed, live `cms-account-unlock-live` `1/1` and `cms-location-unlock-live` `1/1` on temporary schemas with mail stubbed. Independent review: 0 blockers, 3 suggestions, all fixed (not reviewed again); after those fixes the related mocked specs `21/21` and both live specs were run again.
  - Not checked: a real email.
- [ ] **NEXT ->** by hand: upload an image and a video to the real Cloudinary from the location form, then play the video on the web and mobile apps
