# Tasks: Hủy đơn, khóa địa điểm có xem trước và khách không đến (CMS đợt 3)

**Input**: Design documents from `/specs/005-cms-booking-closure/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/

**Tests**: Bắt buộc (constitution V, quy tắc `[PASS]` của workspace). Viết trước, thấy hỏng rồi mới viết mã.

**Organization**: Theo user story; mỗi story kiểm được riêng.

## Phase 1: Setup

- [X] T001 Chạy lint, build, unit và E2E giả lập để lấy mốc; ghi ca hỏng sẵn vào `docs/task.md`

## Phase 2: Foundational

- [X] T002 [P] Viết test rồi thêm `extractActionError` vào `src/shared/utils/apiError.ts` (`apiError.test.ts`): dùng lại `isOutcomeUnknown`; không phản hồi và 5xx là "chưa rõ kết quả", 4xx và `503` có lý do là lý do của backend (FR-019)
- [X] T003 Viết test rồi tạo `src/shared/hooks/useConfirmedAction.ts` (`useConfirmedAction.test.tsx`): không tự gửi lại khi mất mạng, luôn đọc lại các khóa đã cho, báo lỗi (FR-018, FR-019, FR-020, R2)
- [X] T004 [P] Tạo `src/shared/utils/noShow.ts`: kiểu, nhãn, màu của `AdminBookingRow.noShowState` theo `data-model.md` (FR-007, FR-015, FR-022)
- [X] T005 [P] Tạo `e2e/helpers/cms-booking-closure-live-backend.cjs` (dữ liệu theo R9) và khung `e2e/cms-booking-closure-live.spec.ts`
- [X] T006 [P] Đổi khóa truy vấn `owner-bookings` thành `["owner","bookings"]` trong `src/modules/owner/bookings/hooks/useOwnerBookings.ts` và `src/modules/owner/bookings/pages/OwnerBookingsPage/index.tsx` (R7)

**Checkpoint**: Khung sẵn sàng.

## Phase 3: User Story 1 - Quản trị viên hủy đơn (P1) 🎯 MVP

**Goal**: Tìm đơn, xem chi tiết, hủy và hoàn đủ cọc.

**Independent Test**: Hủy một đơn đã cọc; khoản hoàn bằng tiền cọc xuất hiện ở "Đối soát hoàn tiền".

- [X] T007 [P] [US1] Tạo `src/modules/admin/bookings/api.ts` và `src/modules/admin/bookings/status.ts` kèm `status.test.ts`: `data-model.md` `AdminBookingRow.status`, `AdminBookingRow.noShowState`, bảng "Thao tác theo trạng thái"; hủy dùng thời hạn 60 giây (FR-002, R3)
- [X] T008 [US1] Viết `src/modules/admin/bookings/pages/AdminBookingsPage/index.test.tsx`: bộ lọc, giá trị lạ, sắp xếp, chi tiết đủ trường, tên trống, đơn rời danh sách (FR-001, FR-004)
- [X] T009 [US1] Viết lại `src/modules/admin/bookings/pages/AdminBookingsPage/index.tsx` bằng `useListParams`; tạo `src/modules/admin/bookings/components/BookingDrawer/index.tsx`; xóa `config/` và `hooks/`; sửa `src/modules/admin/bookings/index.ts` (FR-001, FR-004, R1)
- [X] T010 [US1] Viết test rồi tạo `src/modules/admin/bookings/components/CancelBookingModal/index.tsx` (`index.test.tsx`): có cọc, không cọc, đã nhận phòng, `data-model.md` `CancelInput.reason`, 409, mất phản hồi, bấm lặp; đơn 1→2 và 2→5 khi hộp đang mở thì chưa gửi, hiện số mới; đọc lại không kèm bộ lọc (có bộ lọc đang bật vẫn thấy số mới), đọc lỗi hoặc mất mạng rồi có lại thì không gửi, đơn không còn hủy được (FR-002, FR-003, FR-018, FR-019, FR-020)
- [X] T011 [P] [US1] Viết test rồi sửa `src/modules/admin/refunds/status.ts` và `src/modules/admin/refunds/components/RefundModal/index.tsx`: nhận chuyển tay khi chưa có tài khoản, `data-model.md` `RefundCompleteInput.adminNote`, hộp xác nhận hiện ghi chú thay tài khoản rỗng, nêu khách nhận được ghi chú, không có nút từ chối khi chưa có tài khoản, ẩn ghi chú trùng lý do hủy (FR-017, R6)
- [X] T012 [US1] E2E giả lập trong `e2e/cms-booking-closure.spec.ts`; sửa phần đơn đặt phòng ở `e2e/uc08-reports.spec.ts` cho khớp cột mới
- [X] T013 [US1] E2E thật: kịch bản 1, 2, 3 của `quickstart.md` trong `e2e/cms-booking-closure-live.spec.ts`

**Checkpoint**: US1 dùng được riêng.

## Phase 4: User Story 2 - Khóa địa điểm có xem trước (P1)

**Goal**: Thấy đơn bị ảnh hưởng rồi mới khóa.

**Independent Test**: Khóa địa điểm có đơn sắp tới và đơn đang ở; chỉ đơn sắp tới bị hủy.

- [X] T014 [P] [US2] Thêm `upcoming` và `cancelBookings` vào `src/modules/admin/locations/api/location.api.ts` theo `data-model.md` `LockInput.cancelBookings`; thời hạn 60 giây khi hủy đơn (FR-008, R3, R4)
- [X] T015 [US2] Viết test rồi tạo `src/modules/admin/locations/components/LockLocationModal/index.tsx` (`index.test.tsx`): xem trước, buộc chọn, không có đơn, đọc lỗi và thử lại, `data-model.md` `LockInput.lockReason`, kết quả, hủy tiếp, mất phản hồi, đơn chen vào sau khi xem, khóa xong mà đọc lại số đơn lỗi, chế độ chỉ hủy đơn và khi không còn đơn (FR-008, FR-009, FR-010, FR-011, FR-019, FR-020)
- [X] T016 [P] [US2] Viết test rồi cho `src/shared/components/LocationDetailDrawer/index.tsx` nhận nhãn nút và nút phụ; phía Chủ cơ sở giữ nguyên (FR-011, FR-012, R8)
- [X] T017 [US2] Nối vào `src/modules/admin/locations/hooks/useAdminLocations.ts`, `useAdminLocationQueries.ts` và `src/modules/admin/locations/pages/AdminLocationsPage/index.tsx`; chi tiết theo dòng mới nhất, ẩn thao tác khi dữ liệu cũ; giữ nguyên mở khóa (FR-011, FR-012, FR-013, FR-018)
- [X] T018 [US2] E2E giả lập trong `e2e/cms-booking-closure.spec.ts`; sửa phần khóa ở `e2e/uc10-admin-moderation.spec.ts`
- [X] T019 [US2] E2E thật: kịch bản 4, 5 trong `e2e/cms-booking-closure-live.spec.ts`

**Checkpoint**: US2 dùng được riêng.

## Phase 5: User Story 3 - Kết luận tranh chấp (P1)

**Goal**: Tìm và kết luận đơn tranh chấp.

**Independent Test**: Kết luận mỗi hướng một đơn, so trạng thái và khoản chi.

- [X] T020 [US3] Viết test rồi thêm số đơn tranh chấp vào `src/modules/admin/bookings/pages/AdminBookingsPage/index.tsx`: hiện khi lớn hơn 0, bấm thì chỉ còn bộ lọc tranh chấp (FR-005)
- [X] T021 [US3] Viết test rồi tạo `src/modules/admin/bookings/components/DecisionModal/index.tsx` (`index.test.tsx`): `data-model.md` `DecisionInput.guestStayed`, `DecisionInput.note`; hậu quả cho khách và Chủ cơ sở, khi Chủ cơ sở báo và khi hệ thống ghi nhận; lối sang hủy đơn; nối vào `BookingDrawer` (FR-006, FR-007, FR-018, FR-019, R5)
- [X] T022 [P] [US3] Viết test rồi sửa `src/modules/notifications/components/NotificationBell.tsx`: hai loại mới, khóa truy vấn bỏ phần sau `?` (FR-021, R7)
- [X] T023 [US3] E2E giả lập trong `e2e/cms-booking-closure.spec.ts`, gồm đi từ thông báo
- [X] T024 [US3] E2E thật: kịch bản 7, 8 trong `e2e/cms-booking-closure-live.spec.ts`

**Checkpoint**: US3 dùng được riêng.

## Phase 6: User Story 4 - Chủ cơ sở báo khách không đến (P2)

**Goal**: Báo trong hạn và thấy bước xử lý.

**Independent Test**: Báo một đơn vừa qua giờ trả phòng; đơn chờ khách phản hồi, chưa có khoản chi.

- [X] T025 [US4] Viết test rồi sửa `src/modules/owner/bookings/hooks/useOwnerBookings.ts`, `src/modules/owner/bookings/config/bookingColumns.tsx`, `src/shared/types/cms.ts`: các trường của `data-model.md` `OwnerBooking`, nút báo thay nút nhận phòng, bước xử lý (FR-014, FR-015)
- [X] T026 [US4] Viết test rồi nối xác nhận báo và lý do hủy vào `src/modules/owner/bookings/pages/OwnerBookingsPage/index.tsx` (`index.test.tsx`); không có nút hủy, không có lời khách (FR-014, FR-015, FR-016, FR-018, FR-019, FR-020)
- [X] T027 [US4] E2E giả lập trong `e2e/cms-booking-closure.spec.ts`
- [X] T028 [US4] E2E thật: kịch bản 6 trong `e2e/cms-booking-closure-live.spec.ts`

**Checkpoint**: Đủ bốn story.

## Phase 7: Polish & Cross-Cutting

- [X] T029 [P] Cập nhật `src/shared/services/mock/cmsMockAdapter.ts` theo R10, đổi `STORAGE_KEY`; phản hồi cho Chủ cơ sở không có lời khách (FR-015)
- [X] T030 Chạy lint, build, toàn bộ unit, E2E giả lập, `routes-ui-audit`, E2E thật của cả ba đợt; xem ảnh sáng, tối, 768px
- [X] T031 Rà soát độc lập theo spec và constitution; sửa lỗi chặn
- [X] T032 Cập nhật `docs/usecase-audit.md` và `docs/task.md`

## Dependencies & Execution Order

- Phase 2 xong mới tới các story. US3 cần `BookingDrawer` của US1 (T009). US2 và US4 độc lập.
- Kịch bản thật 7, 8 dùng đơn tranh chấp có sẵn trong dữ liệu mẫu, không cần US4.
- Trong mỗi story: test, API, giao diện, E2E.

## Parallel Example

```text
Phase 2: T002, T004, T005, T006 cùng lúc; T003 sau T002
Sau T009: T011, T014, T016, T022 cùng lúc (khác tệp)
```

## Implementation Strategy

Làm US1 trước, kiểm xong thì dùng được ngay. Sau đó US2, US3, US4; mỗi story một commit.
