# Tasks: Gỡ vai trò chủ phòng trên Web CMS

**Input**: Design documents from `/specs/011-revoke-owner-role/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/revoke-owner-ui.md](contracts/revoke-owner-ui.md)

**Tests**: Viết test trước, thấy thất bại, rồi mới viết code. Giữ và commit test.

## Phase 1: Setup

- [X] T001 Chạy các lệnh không live trong `specs/011-revoke-owner-role/quickstart.md` làm mốc, ghi lại lỗi có từ trước

## Phase 2: Foundational

- [X] T002 Thêm kiểu dữ liệu vào `src/modules/admin/owners/types/owner.types.ts`, hai đường dẫn vào `src/modules/admin/owners/api/owner.endpoint.ts`, hai lời gọi vào `src/modules/admin/owners/api/owner.api.ts` và khóa bản xem trước (dưới `all`, ngoài `lists()`, R4) vào `src/modules/admin/owners/hooks/queryKeys.ts` theo `contracts/revoke-owner-ui.md` và `data-model.md`: `OwnerRevocationPreview.canRevoke`, `.openBookings`, `.processingPayouts`, `.payablePayouts`, `.payoutsWithoutAccount`, `.activeLocations`, `RevokeOwnerInput.reason`, `RevokeOwnerResult`

## Phase 3: User Story 1 - Gỡ vai trò của chủ phòng không còn việc dở dang (P1) 🎯 MVP

**Independent Test**: Kịch bản 1, 2, 3, 4, 12, 13, 17 trong [quickstart.md](quickstart.md).

- [X] T003 [P] [US1] Thêm ca thất bại vào `src/modules/admin/owners/components/RevokeOwnerModal/index.test.tsx` cho kịch bản 2, 3, 4, 12 (FR-002, FR-004, FR-005, FR-006, FR-007, FR-010)
- [X] T004 [P] [US1] Thêm ca thất bại vào `src/modules/admin/owners/pages/AdminOwnersPage/index.test.tsx` cho kịch bản 1, 2 (đóng hồ sơ), 13, 17 và luồng duyệt, từ chối vẫn như cũ (FR-001, FR-007, FR-012)
- [X] T005 [US1] Viết `src/modules/admin/owners/components/RevokeOwnerModal/index.tsx` theo R1: đọc bản xem trước, hệ quả, khoản còn nợ, ô lý do (`data-model.md` `RevokeOwnerInput.reason`), gửi. `refresh` gồm `adminOwnerQueryKeys.all` (có cả bản xem trước, R4), `["admin-users"]` (hằng ghi tại chỗ như `useAdminUsers.ts`), `adminLocationQueryKeys.all`, `unlockRequestsKey` (FR-002, FR-004 đến FR-007, FR-009)
- [X] T006 [US1] Thêm `canRevoke` và `fullName` vào `src/modules/admin/owners/hooks/useAdminOwnerQueries.ts` theo `data-model.md` `OwnerLocationRecord.canRevoke`, `OwnerLocationRecord.fullName` (R3); thêm `onRevoke` và `useKeepPageInRange` (R6) vào `src/modules/admin/owners/hooks/useAdminOwnerManagement.ts`
- [X] T007 [US1] Thêm nút ở dòng trong `src/modules/admin/owners/config/ownerColumns.tsx`, nút ở hồ sơ và mở hộp thoại trong `src/modules/admin/owners/pages/AdminOwnersPage/index.tsx`; duyệt trong hồ sơ thì cập nhật `canRevoke` của bản đang mở (R3) (FR-001, FR-010)

## Phase 4: User Story 2 - Biết vì sao chưa gỡ được (P1)

**Independent Test**: Kịch bản 5, 6, 7, 16 trong [quickstart.md](quickstart.md).

- [X] T008 [US2] Thêm ca thất bại vào `src/modules/admin/owners/components/RevokeOwnerModal/index.test.tsx` cho kịch bản 5, 6, 7, 16 và liên kết khi không có họ tên (FR-003, FR-008)
- [X] T009 [US2] Thêm danh sách việc còn lại, liên kết (R5) và "Kiểm tra lại" vào `src/modules/admin/owners/components/RevokeOwnerModal/index.tsx` (FR-003, FR-008; R2)

## Phase 5: User Story 3 - Không hiểu sai khi có lỗi (P2)

**Independent Test**: Kịch bản 8, 9, 10, 11, 18 trong [quickstart.md](quickstart.md).

- [X] T010 [US3] Thêm ca thất bại vào `src/modules/admin/owners/components/RevokeOwnerModal/index.test.tsx` cho kịch bản 8, 9, 10, 11, và vào `src/modules/admin/owners/pages/AdminOwnersPage/index.test.tsx` cho kịch bản 18 (FR-008, FR-009)
- [X] T011 [US3] Xử lý lỗi đọc, đọc lại danh sách khi lỗi (R4), chặn đóng khi đang gửi trong `src/modules/admin/owners/components/RevokeOwnerModal/index.tsx`; đóng luôn hồ sơ sau `400`, `404` (R3) trong `src/modules/admin/owners/pages/AdminOwnersPage/index.tsx` (FR-008, FR-009)

## Phase 6: Polish

- [X] T012 [P] Thêm ca thất bại cho kịch bản 14 vào `src/shared/services/mock/cmsMockAdapter.test.ts`, rồi thêm hai API vào `src/shared/services/mock/cmsMockAdapter.ts` theo R7 (FR-011)
- [X] T013 [P] Thêm luồng bị chặn, kiểm tra lại rồi gỡ vào `e2e/uc09-admin-users-owners.spec.ts`, thành một test riêng vì giả lập cũ trả danh sách cho mọi `GET /admin/owners**`
- [X] T014 [P] Viết `e2e/cms-revoke-owner-live.spec.ts` và `e2e/helpers/cms-revoke-owner-live-backend.cjs` cho kịch bản 15, chạy với backend thật (SC-001, SC-002)
- [X] T015 Chạy toàn bộ [quickstart.md](quickstart.md), so với mốc ở T001 (SC-003, SC-004)
- [ ] T016 Cập nhật `docs/task.md` và `docs/usecase-audit.md` (UC-09.5, ghi rõ SRS chưa có)

## Dependencies

- T001 → T002 → T003, T004 → T005 → T006 → T007 → T008 → T009 → T010 → T011 → T015 → T016.
- T012 sau T002. T013, T014 sau T011. T015 chờ cả T012, T013, T014.

## Parallel Opportunities

T003 và T004 sửa file khác nhau. T012 độc lập với các story. T013 và T014 sửa file khác nhau.

## Implementation Strategy

US1 chưa phát hành riêng được: thiếu US2 thì người bị chặn không biết vì sao. Làm hết ba story rồi mới phát hành. Một commit tài liệu spec, một commit code kèm test, một commit cập nhật `docs/`.
